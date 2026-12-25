import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'contour-map-live'

const { theme, problems } = makeColors({
  label: 'Contour Map Live',
  only: 'dark',
  roles: { accent: '#4fd2e6', danger: '#ff6b6b', success: '#5fd6a0', warning: '#f5c15c', pro: '#8fa2ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#070b12',
        'surface-1': '#0b111a',
        'surface-2': '#101823',
        'surface-3': '#17212e',
        'text-primary': '#eef4f8',
        'text-secondary': '#c8d4de',
        'text-muted': '#8e9eae',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#04070c', opacity: 0.3 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.55, layers: [{ wave: 'pink', drone: true, gain: 0.11, filter: { type: 'lowpass', hz: 180, to: 320 }, tremolo: { hz: 0.05, depth: 0.5 } }, { wave: 'sine', notes: ['A2', 'E3'], scatter: 0.012, attack: 0.6, release: 4, gain: 0.05 }, { wave: 'sine', notes: ['E5', 'A5', 'B5', 'E6'], scatter: 0.022, attack: 0.004, release: 1.8, gain: 0.04 }] }, cues: { click: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['E5'], glide: -3, attack: 0.002, release: 0.9, gain: 0.2 }, { wave: 'sine', notes: ['E6'], attack: 0.002, release: 0.5, gain: 0.06 }] }, send: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A5', 'E6'], step: 0.07, attack: 0.002, release: 0.3, gain: 0.12 }] }, done: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['A4', 'E5', 'A5', 'C#6'], step: 0.12, attack: 0.004, release: 1.3, gain: 0.13 }] }, ask: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E5', 'B5'], step: 0.18, attack: 0.004, release: 0.9, gain: 0.13 }] }, error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['A2'], glide: -5, attack: 0.005, release: 0.6, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="A dark topographic map: thin glowing contour lines in teal, blue, and gold ringing several hills, with small triangle summit marks, a faint grid of crosses, a scale bar, and a north arrow" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
