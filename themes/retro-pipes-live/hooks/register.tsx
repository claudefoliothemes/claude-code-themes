import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'retro-pipes-live'

const { theme, problems } = makeColors({
  label: 'Retro Pipes Live',
  only: 'dark',
  roles: { accent: '#e8b45a', danger: '#ff7060', success: '#6fd0a0', warning: '#ffcf7a', pro: '#a9a0f0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a0b14',
        'surface-1': '#0f111b',
        'surface-2': '#151723',
        'surface-3': '#1b1e2b',
        'text-primary': '#f3f2ee',
        'text-secondary': '#d0d0d6',
        'text-muted': '#9698a4',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#05060e', opacity: 0.46 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.8, layers: [{ wave: 'sine', drone: true, notes: ['C2'], gain: 0.05 }, { wave: 'pink', drone: true, gain: 0.04, filter: { type: 'bandpass', hz: 120, to: 280 }, tremolo: { hz: 0.06, depth: 0.5 } }, { wave: 'sine', notes: ['C4', 'G4', 'A4', 'D5', 'E5'], scatter: 0.018, attack: 0.002, release: 1.6, gain: 0.055 }] }, cues: { click: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['G5', 'C6'], attack: 0.002, release: 0.35, gain: 0.15 }, { wave: 'pink', attack: 0.001, release: 0.05, gain: 0.12, filter: { type: 'bandpass', hz: 2200 } }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['C5', 'G5', 'C6'], step: 0.07, attack: 0.003, release: 0.5, gain: 0.15 }] }, done: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['C5', 'C6', 'G5', 'C6'], step: 0.11, attack: 0.005, release: 1.5, gain: 0.14 }] }, ask: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['G5', 'C6'], step: 0.18, attack: 0.003, release: 0.8, gain: 0.15 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="A tangle of glossy 3D pipes in teal, coral, yellow, violet, green, and pink with brass ball joints at each turn, filling a dark space" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
