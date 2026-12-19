import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'letter-board-live'

const { theme, problems } = makeColors({
  label: 'Letter Board Live',
  only: 'dark',
  roles: { accent: '#ffc46b', danger: '#ff6b78', success: '#6fd8a0', warning: '#ffb35c', pro: '#b79bff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#15121f',
        'surface-1': '#1b1727',
        'surface-2': '#211c2f',
        'surface-3': '#282237',
        'text-primary': '#f6f1ea',
        'text-secondary': '#d6cfd8',
        'text-muted': '#9c94a8',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#14111f', opacity: 0.42 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.5, layers: [{ wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 1100, to: 2400 }, tremolo: { hz: 0.09, depth: 0.3 } }, { wave: 'pink', drone: true, gain: 0.1, filter: { type: 'bandpass', hz: 180, to: 320 }, tremolo: { hz: 0.05, depth: 0.4 } }, { wave: 'sine', notes: ['C5', 'E5', 'G5', 'A5', 'C6', 'E6'], scatter: 0.04, attack: 0.002, release: 1.8, gain: 0.05 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['C6', 'G6'], step: 0.05, attack: 0.002, release: 0.7, gain: 0.13 }, { wave: 'pink', attack: 0.001, release: 0.03, gain: 0.14, filter: { type: 'highpass', hz: 2800 } }] }, send: { reverb: 0.4, layers: [{ wave: 'pink', attack: 0.001, release: 0.03, gain: 0.16, filter: { type: 'highpass', hz: 2600 } }, { wave: 'sine', notes: ['E5', 'A5'], step: 0.08, attack: 0.002, release: 0.5, gain: 0.13 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.13, attack: 0.003, release: 1.7, gain: 0.13 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['A5', 'E6'], step: 0.18, attack: 0.002, release: 0.8, gain: 0.14 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['C3'], glide: -5, attack: 0.01, release: 0.5, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="A pixel-art desk at night with a black felt letter board in an oak frame that reads KEEP GOING, YOU ARE CLOSER THAN YOU THINK, ringed with warm fairy lights, beside a plant and a candle, with a rainy city window, books, and a steaming mug" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
