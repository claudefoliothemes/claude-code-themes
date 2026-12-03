import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'crt-plasma'

const { theme, problems } = makeColors({
  label: 'CRT Plasma',
  only: 'dark',
  roles: { accent: '#ff8a3c', danger: '#ff4f7b', success: '#5fe3a1', warning: '#ffb938', pro: '#c88bff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0c0524',
        'surface-1': '#12082e',
        'surface-2': '#170b38',
        'surface-3': '#1c0e42',
        'text-primary': '#ffeedd',
        'text-secondary': '#e3c3d6',
        'text-muted': '#aa8aa8',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0a0420', opacity: 0.55 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.2, layers: [{ wave: 'pink', drone: true, gain: 0.26, filter: { type: 'bandpass', hz: 110, to: 130 }, tremolo: { hz: 0.09, depth: 0.25 } }, { wave: 'pink', drone: true, gain: 0.04, filter: { type: 'bandpass', hz: 7000, to: 8000 }, tremolo: { hz: 0.15, depth: 0.4 } }, { wave: 'sine', notes: ['C4', 'E4', 'G4', 'A4', 'C5', 'E5', 'G5'], scatter: 0.12, attack: 0.002, release: 0.14, gain: 0.08 }] }, cues: { click: { reverb: 0.15, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'C6'], glide: 5, attack: 0.002, release: 0.12, gain: 0.26 }] }, send: { reverb: 0.15, layers: [{ wave: 'sine', notes: ['C5', 'G5', 'C6'], step: 0.05, attack: 0.002, release: 0.08, gain: 0.24 }] }, done: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'C6', 'E6'], step: 0.07, attack: 0.002, release: 0.2, gain: 0.2 }] }, ask: { reverb: 0.2, layers: [{ wave: 'sine', notes: ['G5', 'E5', 'G5'], step: 0.09, attack: 0.002, release: 0.12, gain: 0.24 }] }, error: { reverb: 0.15, layers: [{ wave: 'sine', notes: ['C4', 'C3'], step: 0.12, glide: -4, attack: 0.004, release: 0.3, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="A retro plasma pattern of chunky dithered pixels in indigo, magenta, and orange swirls with dark scanlines" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
