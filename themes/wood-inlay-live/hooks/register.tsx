import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'wood-inlay-live'

const { theme, problems } = makeColors({
  label: 'Wood Inlay Live',
  only: 'dark',
  roles: { accent: '#e9a65a', danger: '#f0705c', success: '#8fc48a', warning: '#f0bb62', pro: '#8fb6e0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0f0906',
        'surface-1': '#160e0a',
        'surface-2': '#1e140e',
        'surface-3': '#281b13',
        'text-primary': '#f8f0e4',
        'text-secondary': '#dccfbd',
        'text-muted': '#a99a86',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0b0604', opacity: 0.26 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.35, layers: [{ wave: 'pink', drone: true, gain: 0.18, filter: { type: 'bandpass', hz: 700, to: 1200 }, tremolo: { hz: 0.13, depth: 0.45 } }, { wave: 'triangle', notes: ['C3', 'G3', 'C4', 'D4', 'E4'], scatter: 0.03, attack: 0.002, release: 0.9, gain: 0.07 }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['C4'], glide: -2, attack: 0.001, release: 0.3, gain: 0.2 }, { wave: 'pink', filter: { type: 'bandpass', hz: 900, to: 400 }, attack: 0.001, release: 0.06, gain: 0.2 }] }, send: { reverb: 0.25, layers: [{ wave: 'triangle', notes: ['G4', 'C5'], step: 0.07, attack: 0.001, release: 0.22, gain: 0.13 }] }, done: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['C4', 'E4', 'G4', 'C5'], step: 0.11, attack: 0.001, release: 0.6, gain: 0.15 }] }, ask: { reverb: 0.35, layers: [{ wave: 'triangle', notes: ['G4', 'D5'], step: 0.17, attack: 0.002, release: 0.5, gain: 0.14 }] }, error: { reverb: 0.25, layers: [{ wave: 'triangle', notes: ['C2'], glide: -4, attack: 0.004, release: 0.6, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="A wood inlay picture of a pale sun with a fanned brown sky over snowy mountains, green pines, a blue river edged with stones, and a brown bear and cub on the bank" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
