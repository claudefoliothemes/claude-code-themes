import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'night-match-live'

const { theme, problems } = makeColors({
  label: 'Night Match Live',
  only: 'dark',
  roles: { accent: '#4fd68a', danger: '#ff6673', success: '#5fe0a0', warning: '#ffd166', pro: '#7db4ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#07111c',
        'surface-1': '#0c1826',
        'surface-2': '#111f30',
        'surface-3': '#17273b',
        'text-primary': '#f1f6f8',
        'text-secondary': '#c8d5de',
        'text-muted': '#93a4b2',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#06101a', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.7, layers: [{ wave: 'pink', drone: true, gain: 0.24, filter: { type: 'bandpass', hz: 380, to: 760 }, tremolo: { hz: 0.07, depth: 0.6 } }, { wave: 'sine', notes: ['G4', 'D5', 'B5'], scatter: 0.018, attack: 0.01, release: 1.8, gain: 0.03 }] }, cues: { click: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['D5', 'G5'], step: 0.05, attack: 0.004, release: 0.4, gain: 0.12 }] }, send: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['G5'], step: 0, attack: 0.004, release: 0.4, gain: 0.13 }] }, done: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['G4', 'B4', 'D5', 'G5'], step: 0.09, attack: 0.004, release: 1.3, gain: 0.13 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['D5', 'A5'], step: 0.18, attack: 0.004, release: 0.9, gain: 0.13 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['G3'], glide: -4, attack: 0.004, release: 0.6, gain: 0.25 }] } } }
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
    const still = <Svg source={SCENE} alt="A packed soccer stadium at night seen from the stands, with floodlight beams over a striped green pitch, a goal at each end, and players in red and blue" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
