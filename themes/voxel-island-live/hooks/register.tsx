import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'voxel-island-live'

const { theme, problems } = makeColors({
  label: 'Voxel Island Live',
  only: 'dark',
  roles: { accent: '#6fd672', danger: '#ff6b7d', success: '#5fd0c0', warning: '#f6c659', pro: '#b79cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a0920',
        'surface-1': '#100e2a',
        'surface-2': '#171434',
        'surface-3': '#1f1b40',
        'text-primary': '#f3f2fb',
        'text-secondary': '#d0cde6',
        'text-muted': '#9c98bd',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#07061a', opacity: 0.28 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.5, layers: [{ wave: 'pink', drone: true, gain: 0.12, filter: { type: 'bandpass', hz: 300, to: 700 }, tremolo: { hz: 0.06, depth: 0.6 } }, { wave: 'pink', drone: true, gain: 0.06, filter: { type: 'bandpass', hz: 1500, to: 2300 }, tremolo: { hz: 0.21, depth: 0.35 } }, { wave: 'triangle', notes: ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'], scatter: 0.04, attack: 0.002, release: 1.4, gain: 0.045 }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['C5'], glide: 5, attack: 0.001, release: 0.14, gain: 0.2 }, { wave: 'pink', filter: { type: 'bandpass', hz: 900, to: 400 }, attack: 0.001, release: 0.05, gain: 0.14 }] }, send: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['E5', 'G5'], step: 0.06, attack: 0.001, release: 0.2, gain: 0.13 }] }, done: { reverb: 0.45, layers: [{ wave: 'triangle', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.09, attack: 0.002, release: 0.7, gain: 0.14 }] }, ask: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['G5', 'C6'], step: 0.16, attack: 0.002, release: 0.5, gain: 0.13 }] }, error: { reverb: 0.25, layers: [{ wave: 'triangle', notes: ['C3'], glide: -4, attack: 0.004, release: 0.5, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="Isometric voxel art at dusk: a floating island of green cubes with a red-roofed cabin, lit windows, and trees at the left, a taller island with a snowy rock, a pine, and a blue waterfall at the right, and a grassy block shelf with a pond along the bottom" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
