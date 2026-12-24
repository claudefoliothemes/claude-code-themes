import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'old-library-live'

const { theme, problems } = makeColors({
  label: 'Old Library Live',
  only: 'dark',
  roles: { accent: '#e6b566', danger: '#f07a6a', success: '#6fc79a', warning: '#f0bd6a', pro: '#b3a0f0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0e0906',
        'surface-1': '#140e0a',
        'surface-2': '#1b130d',
        'surface-3': '#241a12',
        'text-primary': '#f7f0e2',
        'text-secondary': '#d9cdb8',
        'text-muted': '#a59880',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0a0604', opacity: 0.28 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.45, layers: [{ wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 1300, to: 1900 }, tremolo: { hz: 0.09, depth: 0.4 } }, { wave: 'pink', drone: true, gain: 0.14, filter: { type: 'lowpass', hz: 260, to: 420 }, tremolo: { hz: 0.05, depth: 0.5 } }, { wave: 'triangle', notes: ['D2', 'F2'], glide: 2, scatter: 0.004, attack: 0.05, release: 0.5, gain: 0.05 }] }, cues: { click: { reverb: 0.4, layers: [{ wave: 'pink', filter: { type: 'bandpass', hz: 500, to: 1100 }, attack: 0.08, release: 0.5, gain: 0.24 }] }, send: { reverb: 0.3, layers: [{ wave: 'pink', filter: { type: 'bandpass', hz: 1800, to: 3200 }, attack: 0.02, release: 0.18, gain: 0.18 }] }, done: { reverb: 0.6, layers: [{ wave: 'triangle', notes: ['D4', 'A4', 'D5', 'F5'], step: 0.13, attack: 0.006, release: 1.2, gain: 0.13 }] }, ask: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['A4', 'D5'], step: 0.19, attack: 0.005, release: 0.8, gain: 0.13 }] }, error: { reverb: 0.35, layers: [{ wave: 'triangle', notes: ['D2'], glide: -4, attack: 0.008, release: 0.7, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="A dark old library at night: tall wooden shelves of colorful antique books at both sides with candles, a ladder, a globe, and a sleeping gray cat, and an arched window with rain above a desk with a green lamp" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
