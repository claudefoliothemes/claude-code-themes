import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'crt-tv-live'

const { theme, problems } = makeColors({
  label: 'CRT TV Live',
  only: 'dark',
  roles: { accent: '#ffb45e', danger: '#ff5a5a', success: '#5fe38a', warning: '#ffd24d', pro: '#7fc8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#140e0c',
        'surface-1': '#1a1310',
        'surface-2': '#201814',
        'surface-3': '#261d18',
        'text-primary': '#f6efe6',
        'text-secondary': '#d8cbbd',
        'text-muted': '#a8998a',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#120c0a', opacity: 0.5 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.15, layers: [{ wave: 'pink', drone: true, gain: 0.26, filter: { type: 'bandpass', hz: 110, to: 125 }, tremolo: { hz: 0.09, depth: 0.2 } }, { wave: 'pink', drone: true, gain: 0.07, filter: { type: 'bandpass', hz: 5000, to: 7500 }, tremolo: { hz: 0.3, depth: 0.5 } }, { wave: 'sine', notes: ['A2', 'E3'], scatter: 0.02, attack: 0.3, release: 2.2, gain: 0.08 }] }, cues: { click: { reverb: 0.1, layers: [{ wave: 'pink', attack: 0.002, release: 0.22, gain: 0.3, filter: { type: 'bandpass', hz: 3200 } }, { wave: 'sine', notes: ['A2'], attack: 0.002, release: 0.12, gain: 0.26 }] }, send: { reverb: 0.1, layers: [{ wave: 'sine', notes: ['A4', 'E5'], step: 0.06, attack: 0.002, release: 0.08, gain: 0.24 }] }, done: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['A3', 'E4', 'A4'], step: 0.1, attack: 0.01, release: 1, gain: 0.18 }] }, ask: { reverb: 0.15, layers: [{ wave: 'sine', notes: ['E5', 'A5'], step: 0.1, attack: 0.002, release: 0.14, gain: 0.24 }] }, error: { reverb: 0.15, layers: [{ wave: 'pink', attack: 0.002, release: 0.3, gain: 0.26, filter: { type: 'bandpass', hz: 1800 } }, { wave: 'sine', notes: ['A2'], glide: -6, attack: 0.006, release: 0.4, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="An old charcoal television on a wooden stand showing color bars, in a wood-panelled room at night with a glowing table lamp, a tape deck reading 12:00, a row of tapes, a framed print, and a potted plant" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
