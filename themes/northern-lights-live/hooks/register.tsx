import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'northern-lights-live'

const { theme, problems } = makeColors({
  label: 'Northern Lights Live',
  only: 'dark',
  roles: { accent: '#5fe3a8', danger: '#ff6b81', success: '#7be0c0', warning: '#ffd27a', pro: '#c49bff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#081320',
        'surface-1': '#0c1929',
        'surface-2': '#101f32',
        'surface-3': '#14253b',
        'text-primary': '#eaf6f4',
        'text-secondary': '#c3d9dc',
        'text-muted': '#8aa5b0',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#06101c', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.7, layers: [{ wave: 'pink', drone: true, gain: 0.34, filter: { type: 'bandpass', hz: 220, to: 520 }, tremolo: { hz: 0.05, depth: 0.55 } }, { wave: 'sine', notes: ['E3', 'B3', 'E4'], scatter: 0.025, attack: 0.5, release: 3, gain: 0.1 }, { wave: 'sine', notes: ['B5', 'E6', 'G6', 'B6'], scatter: 0.03, attack: 0.01, release: 2, gain: 0.06 }] }, cues: { click: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['E5', 'G5', 'B5', 'D6'], glide: 1, attack: 0.008, release: 0.8, gain: 0.2 }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['B4', 'E5', 'B5'], step: 0.09, attack: 0.006, release: 0.5, gain: 0.18 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['E4', 'B4', 'E5', 'G5'], step: 0.14, attack: 0.02, release: 1.8, gain: 0.15 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['G5', 'B5'], step: 0.2, attack: 0.006, release: 0.9, gain: 0.17 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['E3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="Green northern lights with pink lower edges hanging in tall rays over snowy mountains and a dark pine forest, reflected in a frozen lake under a starry sky" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
