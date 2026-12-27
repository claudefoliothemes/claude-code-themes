import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'konbini-night-live'

const { theme, problems } = makeColors({
  label: 'Konbini Night Live',
  only: 'dark',
  roles: { accent: '#9d8cff', danger: '#ff6b7a', success: '#5fd6a0', warning: '#ffc24a', pro: '#ff7ab0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#070910',
        'surface-1': '#0b0e18',
        'surface-2': '#111522',
        'surface-3': '#181d2d',
        'text-primary': '#f2f4fb',
        'text-secondary': '#cbd2e4',
        'text-muted': '#959fb8',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#05070f', opacity: 0.3 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.6, layers: [{ wave: 'pink', drone: true, gain: 0.15, filter: { type: 'bandpass', hz: 1100, to: 2200 }, tremolo: { hz: 0.07, depth: 0.3 } }, { wave: 'sine', drone: true, notes: ['B1'], gain: 0.045, tremolo: { hz: 0.05, depth: 0.4 } }, { wave: 'sine', notes: ['E6', 'G6', 'B6', 'D7'], scatter: 0.07, attack: 0.002, release: 0.5, glide: 2, gain: 0.03 }] }, cues: { click: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['G5', 'E5'], step: 0.24, attack: 0.004, release: 0.9, gain: 0.2 }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E5', 'B5'], step: 0.07, glide: 1, attack: 0.002, release: 0.3, gain: 0.15 }] }, done: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['E5', 'G5', 'B5', 'E6'], step: 0.11, attack: 0.003, release: 1.3, gain: 0.13 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['G5', 'B5'], step: 0.16, attack: 0.002, release: 0.7, gain: 0.15 }] }, error: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['E3'], glide: -5, attack: 0.005, release: 0.7, gain: 0.24 }] } } }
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
    const still = <Svg source={SCENE} alt="An anime-style night street in the rain: a lit convenience store with shelves behind its glass front, a bicycle, and a black cat by the door on the right, three glowing vending machines under a street lamp on the left, and their lights mirrored in the wet road" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
