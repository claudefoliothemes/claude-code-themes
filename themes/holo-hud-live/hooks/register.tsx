import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'holo-hud-live'

const { theme, problems } = makeColors({
  label: 'Holo HUD Live',
  only: 'dark',
  roles: { accent: '#3fe0ff', danger: '#ff5f78', success: '#5fe3a6', warning: '#ffb347', pro: '#8f9cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#04080f',
        'surface-1': '#08101a',
        'surface-2': '#0d1824',
        'surface-3': '#142230',
        'text-primary': '#eef9fd',
        'text-secondary': '#c2d7e2',
        'text-muted': '#89a2b3',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#02060c', opacity: 0.28 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.4, layers: [{ wave: 'pink', drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 110, to: 170 }, tremolo: { hz: 0.08, depth: 0.4 } }, { wave: 'pink', drone: true, gain: 0.03, filter: { type: 'bandpass', hz: 3200, to: 4200 }, tremolo: { hz: 0.3, depth: 0.5 } }, { wave: 'sine', notes: ['A2', 'E3', 'A3'], scatter: 0.012, attack: 0.8, release: 4, gain: 0.05 }, { wave: 'sine', notes: ['B5', 'D6', 'E6'], scatter: 0.05, attack: 0.002, release: 0.08, gain: 0.035 }] }, cues: { click: { reverb: 0.25, layers: [{ wave: 'sine', notes: ['E5'], glide: 7, attack: 0.002, release: 0.16, gain: 0.2 }, { wave: 'sine', notes: ['B5', 'E6'], step: 0.07, attack: 0.002, release: 0.12, gain: 0.1 }] }, send: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['A5', 'E6'], step: 0.06, attack: 0.002, release: 0.2, gain: 0.12 }] }, done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['A4', 'C#5', 'E5', 'A5'], step: 0.1, attack: 0.003, release: 1, gain: 0.13 }] }, ask: { reverb: 0.45, layers: [{ wave: 'sine', notes: ['E5', 'A5'], step: 0.16, attack: 0.003, release: 0.7, gain: 0.13 }] }, error: { reverb: 0.25, layers: [{ wave: 'triangle', notes: ['A2'], glide: -4, attack: 0.004, release: 0.5, gain: 0.26 }] } } }
// Set once a Claude Code from before theme sound has refused it.
let isSoundRefused = false

// The theme stands for the session; re-send it when a client attaches so one that joined late gets it.
async function applyLook($: EngineInterface): Promise<void> {
  let set: Awaited<ReturnType<EngineInterface['theme']['set']>> | undefined
  if (!isSoundRefused) {
    try {
      set = await $.theme.set({ ...LOOK, sound: SOUND } as ThemeSetArgs)
    } catch {
      isSoundRefused = true
    }
  }
  set ??= await $.theme.set(LOOK)

  $.ui.status(set.isDrawn ? undefined : set.reason)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await applyLook($)

    return next(e)
  })

  on('session.attach', async ($, e, next) => {
    const result = await next(e)

    await applyLook($)

    return result
  })

  // Drawn once, as a plain image (cheaper than isInteractive's frame); the scene's own CSS moves it.
  // Never redraw it on a timer: each redraw blanks the backdrop and slows the app.
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.plugin !== $.plugin.name || e.props.scene !== SCENE_NAME) {
      return next(e)
    }
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    const still = <Svg source={SCENE} alt="A science fiction hologram display in cyan on blue-black: a dial of turning rings with a radar sweep, a bar chart, and a waveform at the left, and a wireframe globe, a cluster of hexagon cells, and a gauge at the right, over a spectrum along the bottom" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
