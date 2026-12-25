import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'banknote-live'

const { theme, problems } = makeColors({
  label: 'Banknote Live',
  only: 'dark',
  roles: { accent: '#e0b354', danger: '#ff6b6b', success: '#6fd3a0', warning: '#f0c060', pro: '#a58bf0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#08110d',
        'surface-1': '#0c1712',
        'surface-2': '#111e18',
        'surface-3': '#172720',
        'text-primary': '#f4f1e4',
        'text-secondary': '#cfd4c4',
        'text-muted': '#98a393',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#06100c', opacity: 0.28 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.3, layers: [{ wave: 'pink', drone: true, gain: 0.05, filter: { type: 'lowpass', hz: 180, to: 260 }, tremolo: { hz: 0.07, depth: 0.5 } }, { wave: 'pink', scatter: 1.5, attack: 0.001, release: 0.02, gain: 0.05, filter: { type: 'bandpass', hz: 3200, to: 2400 } }, { wave: 'sine', notes: ['D4', 'A4', 'D5', 'F#5'], scatter: 0.02, attack: 0.05, release: 2.4, gain: 0.04 }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['A6'], attack: 0.001, release: 0.3, gain: 0.08 }, { wave: 'pink', filter: { type: 'bandpass', hz: 2600, to: 1400 }, attack: 0.001, release: 0.05, gain: 0.22 }] }, send: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['D6', 'A6'], step: 0.06, attack: 0.001, release: 0.2, gain: 0.1 }] }, done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'F#5', 'A5', 'D6'], step: 0.11, attack: 0.002, release: 1.2, gain: 0.13 }] }, ask: { reverb: 0.45, layers: [{ wave: 'sine', notes: ['A5', 'D6'], step: 0.18, attack: 0.002, release: 0.8, gain: 0.13 }] }, error: { reverb: 0.25, layers: [{ wave: 'triangle', notes: ['D3'], glide: -5, attack: 0.004, release: 0.5, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="Gold and pale green rosettes of fine looping lines, an eight-point star, and woven ribbon borders engraved on dark green paper, with a strip of green, gold, and violet foil at the right" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
