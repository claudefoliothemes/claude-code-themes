import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'hi-fi-live'

const { theme, problems } = makeColors({
  label: 'Hi-Fi Live',
  only: 'dark',
  roles: { accent: '#f2a947', danger: '#ff6a55', success: '#5fd694', warning: '#f6c25c', pro: '#9fb0ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0d0907',
        'surface-1': '#130e0b',
        'surface-2': '#1a1410',
        'surface-3': '#231b16',
        'text-primary': '#f8f1e6',
        'text-secondary': '#dacfc0',
        'text-muted': '#a69a8a',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#090605', opacity: 0.26 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.35, layers: [{ wave: 'pink', drone: true, gain: 0.07, filter: { type: 'bandpass', hz: 2600, to: 3600 }, tremolo: { hz: 0.4, depth: 0.2 } }, { wave: 'triangle', notes: ['F2', 'C3', 'A3'], scatter: 0.016, attack: 0.3, release: 3, gain: 0.08 }, { wave: 'sine', notes: ['E4', 'G4', 'A4', 'C5', 'D5'], scatter: 0.03, attack: 0.06, release: 2, gain: 0.045 }] }, cues: { click: { reverb: 0.25, layers: [{ wave: 'sine', notes: ['F2'], glide: -5, attack: 0.002, release: 0.35, gain: 0.3 }, { wave: 'pink', filter: { type: 'bandpass', hz: 1800, to: 700 }, attack: 0.001, release: 0.06, gain: 0.16 }] }, send: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['A4', 'C5'], step: 0.07, attack: 0.003, release: 0.25, gain: 0.12 }] }, done: { reverb: 0.45, layers: [{ wave: 'triangle', notes: ['F4', 'A4', 'C5', 'E5'], step: 0.1, attack: 0.004, release: 0.9, gain: 0.14 }] }, ask: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['C5', 'G5'], step: 0.17, attack: 0.004, release: 0.6, gain: 0.13 }] }, error: { reverb: 0.25, layers: [{ wave: 'triangle', notes: ['F2'], glide: -5, attack: 0.005, release: 0.6, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="A vintage stereo set into walnut: a reel to reel tape deck and green level lights at the left, two amber needle meters, glowing vacuum tubes, and a big metal knob at the right, and a lit radio tuner below a speaker" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
