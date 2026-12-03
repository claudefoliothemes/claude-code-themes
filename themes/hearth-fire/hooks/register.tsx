import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'hearth-fire'

const { theme, problems } = makeColors({
  label: 'Hearth Fire',
  only: 'dark',
  roles: { accent: '#ff9a3c', danger: '#ff6257', success: '#9ccf7a', warning: '#ffc857', pro: '#e0a3ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#150b08',
        'surface-1': '#1c100b',
        'surface-2': '#23150e',
        'surface-3': '#2a1a12',
        'text-primary': '#fff0e0',
        'text-secondary': '#e8cdb4',
        'text-muted': '#b89a82',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#140a07', opacity: 0.55 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.15, layers: [{ wave: 'pink', drone: true, gain: 0.42, filter: { type: 'bandpass', hz: 220, to: 480 }, tremolo: { hz: 0.13, depth: 0.45 } }, { wave: 'pink', drone: true, gain: 0.08, filter: { type: 'bandpass', hz: 2400, to: 3800 }, tremolo: { hz: 0.37, depth: 0.7 } }, { wave: 'sine', notes: ['C6', 'F6', 'A6', 'D7', 'G7'], scatter: 0.5, attack: 0.001, release: 0.03, gain: 0.07 }] }, cues: { click: { reverb: 0.15, layers: [{ wave: 'pink', attack: 0.002, release: 0.16, gain: 0.3, filter: { type: 'bandpass', hz: 1600 } }, { wave: 'sine', notes: ['D3', 'F3', 'A3'], attack: 0.004, release: 0.3, gain: 0.2 }] }, send: { reverb: 0.2, layers: [{ wave: 'pink', attack: 0.05, release: 0.4, gain: 0.26, filter: { type: 'bandpass', hz: 500, to: 1400 } }] }, done: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D4', 'A4', 'F5'], step: 0.12, attack: 0.01, release: 1.2, gain: 0.16 }] }, ask: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['A4', 'D5'], step: 0.16, attack: 0.006, release: 0.6, gain: 0.2 }] }, error: { reverb: 0.2, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.5, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="A wide orange and yellow fire burning over charred logs along the bottom of a dark brick wall, with sparks rising" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
