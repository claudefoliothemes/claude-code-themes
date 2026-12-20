import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'braille-stars-live'

const { theme, problems } = makeColors({
  label: 'Braille Stars Live',
  only: 'dark',
  roles: { accent: '#8ea2ff', danger: '#ff6b7a', success: '#6fd39a', warning: '#f2c45a', pro: '#b48cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a0e1d',
        'surface-1': '#10152a',
        'surface-2': '#151b33',
        'surface-3': '#181e39',
        'text-primary': '#e9edfb',
        'text-secondary': '#c0c8e2',
        'text-muted': '#949fc2',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0a0e1d', opacity: 0.45 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.8, layers: [{ wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 80, to: 170 }, tremolo: { hz: 0.04, depth: 0.4 } }, { wave: 'sine', notes: ['E2', 'B2'], scatter: 0.02, attack: 0.5, release: 3.2, gain: 0.1 }, { wave: 'sine', notes: ['E6', 'G#6', 'B6', 'C#7'], scatter: 0.05, attack: 0.003, release: 1.4, gain: 0.035 }] }, cues: { click: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['E5', 'B5', 'E6', 'G#6'], step: 0.05, attack: 0.004, release: 0.9, gain: 0.14 }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['B5', 'E6'], step: 0.07, glide: 3, attack: 0.003, release: 0.35, gain: 0.14 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['E5', 'G#5', 'B5', 'E6'], step: 0.13, attack: 0.006, release: 1.7, gain: 0.13 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['G#5', 'C#6'], step: 0.2, attack: 0.006, release: 0.9, gain: 0.15 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['E3'], glide: -6, attack: 0.01, release: 0.6, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="A dark indigo night sky made of small braille dots, denser along a diagonal band, with a constellation of bright dots joined by thin lines at the top right" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
