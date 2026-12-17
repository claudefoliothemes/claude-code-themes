import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'pearl-inlay-live'

const { theme, problems } = makeColors({
  label: 'Pearl Inlay Live',
  only: 'dark',
  roles: { accent: '#9fdcd2', danger: '#ff7161', success: '#7fdcb0', warning: '#ffcb80', pro: '#d3b3e6' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0c090b',
        'surface-1': '#120e11',
        'surface-2': '#181417',
        'surface-3': '#1f1a1e',
        'text-primary': '#f3f3f1',
        'text-secondary': '#d0d0d0',
        'text-muted': '#98959a',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#070506', opacity: 0.28 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.85, layers: [{ wave: 'pink', drone: true, gain: 0.05, filter: { type: 'bandpass', hz: 180, to: 420 }, tremolo: { hz: 0.05, depth: 0.5 } }, { wave: 'sine', notes: ['D4', 'E4', 'G4', 'A4', 'B4', 'D5'], scatter: 0.016, attack: 0.002, release: 2.8, glide: -0.3, gain: 0.065 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D6', 'A6'], attack: 0.002, release: 0.6, gain: 0.12 }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['G5', 'A5', 'D6'], step: 0.08, attack: 0.002, release: 0.7, gain: 0.15 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['D5', 'G5', 'A5', 'D6'], step: 0.15, attack: 0.003, release: 2, gain: 0.14 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['A5', 'D6'], step: 0.2, attack: 0.002, release: 0.9, gain: 0.15 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="A Korean mother-of-pearl lacquer picture on black: three cranes flying past a full moon, curling clouds, a pine tree, layered mountains, and running water, all in iridescent silver, teal, and pink shell with a patterned border" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
