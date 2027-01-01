import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'paper-hearts-live'

const { theme, problems } = makeColors({
  label: 'Paper Hearts Live',
  only: 'light',
  roles: { accent: '#b8325a', danger: '#c2371f', success: '#2f7d4f', warning: '#a06a10', pro: '#6b56b8' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#f3e6e7',
        'surface-1': '#faf1f1',
        'surface-2': '#fffbfb',
        'text-primary': '#2a1c22',
        'text-secondary': '#4c3a42',
        'text-muted': '#6e5a63',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#fdf6f5', opacity: 0.34 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.5, layers: [{ wave: 'pink', drone: true, gain: 0.045, filter: { type: 'bandpass', hz: 2400, to: 4600 }, tremolo: { hz: 0.23, depth: 0.85 } }, { wave: 'triangle', notes: ['C6', 'E6', 'G6', 'A6', 'C7', 'E7'], scatter: 0.02, attack: 0.003, release: 1.7, gain: 0.04 }] }, cues: { click: { reverb: 0.45, layers: [{ wave: 'triangle', notes: ['G6'], attack: 0.002, release: 0.4, gain: 0.14 }, { wave: 'pink', filter: { type: 'bandpass', hz: 3200, to: 1800 }, attack: 0.002, release: 0.09, gain: 0.06 }] }, send: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['C6', 'E6', 'G6'], step: 0.09, attack: 0.003, release: 0.7, gain: 0.12 }] }, done: { reverb: 0.6, layers: [{ wave: 'triangle', notes: ['C6', 'E6', 'G6', 'C7'], step: 0.14, attack: 0.003, release: 1.6, gain: 0.11 }] }, ask: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['E6', 'A6'], step: 0.2, attack: 0.003, release: 0.9, gain: 0.12 }] }, error: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['D4'], glide: -3, attack: 0.006, release: 0.6, gain: 0.18 }] } } }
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
    const still = <Svg source={SCENE} alt="Garlands of folded paper hearts in rose, blush, coral, and deep red hanging on thin threads down both sides of a near-white page, with loose hearts drifting down onto a low pile along the bottom, an open pink envelope with hearts in it on the left, and a cream letter sealed with a red wax heart on the right" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
