import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'blueprint-live'

const { theme, problems } = makeColors({
  label: 'Blueprint Live',
  only: 'dark',
  roles: { accent: '#ffc75c', danger: '#ff7a8a', success: '#8fe0b8', warning: '#ffb35c', pro: '#b9a8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a1c44',
        'surface-1': '#0d2352',
        'surface-2': '#112a5f',
        'surface-3': '#15316c',
        'text-primary': '#eef4ff',
        'text-secondary': '#c6d5f0',
        'text-muted': '#8ea3cc',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#081a40', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.45, layers: [{ wave: 'pink', drone: true, gain: 0.16, filter: { type: 'bandpass', hz: 140, to: 300 }, tremolo: { hz: 0.05, depth: 0.4 } }, { wave: 'pink', scatter: 0.22, attack: 0.02, release: 0.2, gain: 0.06, filter: { type: 'bandpass', hz: 2200 } }, { wave: 'sine', notes: ['E6'], scatter: 0.5, attack: 0.001, release: 0.04, gain: 0.03 }, { wave: 'sine', notes: ['D4', 'A4', 'D5', 'F5'], scatter: 0.03, attack: 0.01, release: 1.6, gain: 0.06 }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['E6'], attack: 0.001, release: 0.05, gain: 0.2 }, { wave: 'pink', attack: 0.005, release: 0.1, gain: 0.2, filter: { type: 'bandpass', hz: 2400 } }] }, send: { reverb: 0.3, layers: [{ wave: 'pink', attack: 0.02, release: 0.22, gain: 0.22, filter: { type: 'bandpass', hz: 1600, to: 3000 } }, { wave: 'sine', notes: ['A5', 'D6'], step: 0.08, attack: 0.003, release: 0.3, gain: 0.14 }] }, done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'F5', 'A5', 'D6'], step: 0.11, attack: 0.004, release: 1.2, gain: 0.15 }] }, ask: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A5', 'D6'], step: 0.16, attack: 0.003, release: 0.6, gain: 0.17 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['D4'], glide: -5, attack: 0.01, release: 0.5, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="A dark blue blueprint with a white grid and border, and white hand-drawn line drawings of two meshed gears over a piston in a hatched cylinder, a wind turbine on a lattice tower, an airship, a dashed circle with an amber radius, and a title block in the corner" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
