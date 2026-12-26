import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'water-lilies-live'

const { theme, problems } = makeColors({
  label: 'Water Lilies Live',
  only: 'light',
  roles: { accent: '#23775a', danger: '#c0392b', success: '#2f7d4f', warning: '#a06a10', pro: '#6b56b8' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#e8f0ea',
        'surface-1': '#f1f6f2',
        'surface-2': '#fafcfa',
        'text-primary': '#172420',
        'text-secondary': '#33453d',
        'text-muted': '#54665e',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#f1f6f2', opacity: 0.34 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.55, layers: [{ wave: 'pink', drone: true, gain: 0.13, filter: { type: 'bandpass', hz: 420, to: 900 }, tremolo: { hz: 0.11, depth: 0.6 } }, { wave: 'sine', notes: ['E6', 'G6', 'A6', 'B6'], glide: 3, scatter: 0.06, attack: 0.004, release: 0.12, gain: 0.035 }, { wave: 'sine', notes: ['D4', 'F#4', 'A4', 'B4', 'D5', 'F#5'], scatter: 0.02, attack: 0.05, release: 3, gain: 0.06 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['A5'], glide: -7, attack: 0.002, release: 0.3, gain: 0.18 }, { wave: 'pink', filter: { type: 'bandpass', hz: 1400, to: 600 }, attack: 0.002, release: 0.12, gain: 0.08 }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'F#5', 'A5'], step: 0.08, attack: 0.004, release: 0.6, gain: 0.14 }] }, done: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['D5', 'F#5', 'A5', 'D6'], step: 0.13, attack: 0.008, release: 1.8, gain: 0.13 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['F#5', 'A5'], step: 0.2, attack: 0.004, release: 0.9, gain: 0.15 }] }, error: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['D3'], glide: -4, attack: 0.006, release: 0.7, gain: 0.24 }] } } }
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
    const still = <Svg source={SCENE} alt="An Impressionist painting of a lily pond in daylight: a green arched footbridge, hanging willow, reeds with violet irises, and pink and white water lilies on round pads, in short dabs of green, blue, and lilac paint" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
