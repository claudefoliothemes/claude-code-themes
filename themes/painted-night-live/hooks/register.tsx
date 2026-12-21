import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'painted-night-live'

const { theme, problems } = makeColors({
  label: 'Painted Night Live',
  only: 'dark',
  roles: { accent: '#f2c747', danger: '#ff6b7a', success: '#7fd6a4', warning: '#f2a94f', pro: '#8fb2ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#080f2b',
        'surface-1': '#0c1535',
        'surface-2': '#101b3f',
        'surface-3': '#152149',
        'text-primary': '#f2f1e6',
        'text-secondary': '#cfd3e6',
        'text-muted': '#99a3c7',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#070d26', opacity: 0.5 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.8, layers: [{ wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 110, to: 240 }, tremolo: { hz: 0.05, depth: 0.5 } }, { wave: 'sine', notes: ['D3', 'A3', 'F3'], scatter: 0.02, attack: 0.7, release: 3.6, gain: 0.09 }, { wave: 'sine', notes: ['A4', 'D5', 'F5', 'A5', 'C6'], scatter: 0.022, attack: 0.01, release: 2.6, gain: 0.045 }] }, cues: { click: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['D5', 'F5', 'A5', 'D6'], step: 0.05, attack: 0.006, release: 1.5, gain: 0.13 }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['A4', 'D5'], step: 0.08, attack: 0.004, release: 0.5, gain: 0.15 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['D4', 'F4', 'A4', 'D5'], step: 0.15, attack: 0.01, release: 2, gain: 0.13 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['F5', 'A5'], step: 0.22, attack: 0.008, release: 1, gain: 0.15 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="An oil-painting night sky of swirling blue brush strokes with yellow ringed stars and an orange crescent moon, over dark blue hills, a village with lit windows and a steeple, and a tall dark cypress at the left" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
