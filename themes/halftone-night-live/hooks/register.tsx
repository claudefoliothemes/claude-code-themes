import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'halftone-night-live'

const { theme, problems } = makeColors({
  label: 'Halftone Night Live',
  only: 'dark',
  roles: { accent: '#ff7a92', danger: '#ff6a5c', success: '#6fd6b0', warning: '#ffcf6b', pro: '#7fa8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0e0d16',
        'surface-1': '#13121d',
        'surface-2': '#191826',
        'surface-3': '#201f30',
        'text-primary': '#f8f1ec',
        'text-secondary': '#d6cfdc',
        'text-muted': '#a09ab2',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0c0b13', opacity: 0.34 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.6, layers: [{ wave: 'pink', drone: true, gain: 0.12, filter: { type: 'bandpass', hz: 1400, to: 2200 }, tremolo: { hz: 0.12, depth: 0.6 } }, { wave: 'triangle', notes: ['A2', 'E3', 'C#4'], scatter: 0.02, attack: 0.8, release: 3.4, gain: 0.08 }, { wave: 'sine', notes: ['E4', 'G#4', 'B4', 'C#5'], scatter: 0.018, attack: 0.3, release: 2.6, gain: 0.05 }] }, cues: { click: { reverb: 0.25, layers: [{ wave: 'pink', filter: { type: 'bandpass', hz: 700, to: 260 }, attack: 0.002, release: 0.16, gain: 0.3 }, { wave: 'sine', notes: ['A2'], glide: -7, attack: 0.002, release: 0.2, gain: 0.2 }] }, send: { reverb: 0.3, layers: [{ wave: 'pink', filter: { type: 'bandpass', hz: 900, to: 2400 }, attack: 0.01, release: 0.2, gain: 0.16 }] }, done: { reverb: 0.6, layers: [{ wave: 'triangle', notes: ['A4', 'C#5', 'E5'], step: 0.11, attack: 0.004, release: 0.9, gain: 0.14 }] }, ask: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['E5', 'B4'], step: 0.17, attack: 0.004, release: 0.6, gain: 0.14 }] }, error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['A2'], glide: -5, attack: 0.006, release: 0.6, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="A halftone print of blue mountain ridges at night under a pink and yellow sun, with black pines edged in pink along a lake that holds its reflection" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
