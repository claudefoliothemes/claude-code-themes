import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'notebook-doodles-live'

const { theme, problems } = makeColors({
  label: 'Notebook Doodles Live',
  only: 'light',
  roles: { accent: '#2440b3', danger: '#c53030', success: '#2f7d4f', warning: '#a86a12', pro: '#5a4fb0' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#eceae2',
        'surface-1': '#f6f5ef',
        'surface-2': '#fbfaf6',
        'text-primary': '#22252e',
        'text-secondary': '#444856',
        'text-muted': '#62677a',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#f6f5ef', opacity: 0.38 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.3, layers: [{ wave: 'pink', drone: true, gain: 0.12, filter: { type: 'bandpass', hz: 220, to: 420 }, tremolo: { hz: 0.05, depth: 0.4 } }, { wave: 'pink', scatter: 0.25, attack: 0.015, release: 0.14, gain: 0.055, filter: { type: 'bandpass', hz: 3000 } }, { wave: 'sine', notes: ['D5', 'E5', 'G5', 'A5', 'B5'], scatter: 0.03, attack: 0.004, release: 1.2, gain: 0.07 }] }, cues: { click: { reverb: 0.2, layers: [{ wave: 'pink', attack: 0.008, release: 0.1, gain: 0.24, filter: { type: 'bandpass', hz: 2800 } }, { wave: 'sine', notes: ['G5', 'A5', 'B5'], attack: 0.004, release: 0.35, gain: 0.12 }] }, send: { reverb: 0.2, layers: [{ wave: 'pink', attack: 0.02, release: 0.25, gain: 0.2, filter: { type: 'bandpass', hz: 900, to: 2600 } }] }, done: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D5', 'G5', 'B5'], step: 0.11, attack: 0.004, release: 1.1, gain: 0.15 }] }, ask: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['B5', 'G5', 'B5'], step: 0.13, attack: 0.003, release: 0.5, gain: 0.16 }] }, error: { reverb: 0.2, layers: [{ wave: 'sine', notes: ['D4'], glide: -5, attack: 0.01, release: 0.5, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="A sheet of white ruled notebook paper with a red margin line and blue ballpoint doodles: a waving stick figure, a star, a red hatched heart, a cube, a ringed planet with a paper plane, a tic-tac-toe game, a smiling face, and a small boat on a wavy line" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
