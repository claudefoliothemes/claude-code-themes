import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'liquid-chrome-live'

const { theme, problems } = makeColors({
  label: 'Liquid Chrome Live',
  only: 'dark',
  roles: { accent: '#9db4ff', danger: '#ff6b8f', success: '#7be0c0', warning: '#f4c27a', pro: '#c79bff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#090a10',
        'surface-1': '#0e1017',
        'surface-2': '#13161f',
        'surface-3': '#191c27',
        'text-primary': '#f1f3fa',
        'text-secondary': '#cacfde',
        'text-muted': '#9399ac',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#07080c', opacity: 0.45 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.8, layers: [{ wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 70, to: 160 }, tremolo: { hz: 0.05, depth: 0.5 } }, { wave: 'sine', drone: true, notes: ['B1'], gain: 0.05, tremolo: { hz: 0.07, depth: 0.5 } }, { wave: 'sine', notes: ['F#5', 'B5', 'C#6', 'F#6'], scatter: 0.024, glide: -1, attack: 0.08, release: 2.8, gain: 0.035 }] }, cues: { click: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['B4'], glide: -9, attack: 0.003, release: 0.5, gain: 0.18 }, { wave: 'sine', notes: ['F#6'], attack: 0.004, release: 1.2, gain: 0.05 }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['F#5'], glide: 5, attack: 0.004, release: 0.35, gain: 0.14 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['B4', 'F#5', 'C#6', 'F#6'], step: 0.13, attack: 0.01, release: 1.8, gain: 0.12 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['C#6', 'F#6'], step: 0.2, attack: 0.006, release: 0.9, gain: 0.13 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['B2'], glide: -6, attack: 0.008, release: 0.7, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="Flowing folds of black liquid metal with bright silver edges and reflections in deep blue, violet, and rose" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
