import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'fluted-glass-live'

const { theme, problems } = makeColors({
  label: 'Fluted Glass Live',
  only: 'dark',
  roles: { accent: '#7fa2ff', danger: '#ff7378', success: '#69d8b8', warning: '#ffb877', pro: '#cf8dff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#090a14',
        'surface-1': '#0d0f1c',
        'surface-2': '#121526',
        'surface-3': '#181c31',
        'text-primary': '#f1f3fb',
        'text-secondary': '#cbd0e4',
        'text-muted': '#939ab5',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#06070f', opacity: 0.36 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.85, layers: [{ wave: 'sine', drone: true, notes: ['C2'], gain: 0.05, tremolo: { hz: 0.06, depth: 0.5 } }, { wave: 'pink', drone: true, gain: 0.12, filter: { type: 'bandpass', hz: 300, to: 520 }, tremolo: { hz: 0.05, depth: 0.6 } }, { wave: 'sine', notes: ['G4', 'C5', 'D5', 'G5', 'B5'], scatter: 0.024, attack: 0.05, release: 3, gain: 0.045 }] }, cues: { click: { reverb: 0.85, layers: [{ wave: 'sine', notes: ['C6'], attack: 0.002, release: 1.3, gain: 0.1 }, { wave: 'sine', notes: ['G6'], attack: 0.002, release: 0.8, gain: 0.04 }] }, send: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['G5'], glide: 5, attack: 0.004, release: 0.35, gain: 0.13 }] }, done: { reverb: 0.85, layers: [{ wave: 'sine', notes: ['C5', 'G5', 'D6'], step: 0.13, attack: 0.006, release: 1.6, gain: 0.13 }] }, ask: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['D6', 'G5'], step: 0.18, attack: 0.005, release: 0.9, gain: 0.13 }] }, error: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['C3'], glide: -6, attack: 0.008, release: 0.7, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="Dark vertical ribs of fluted glass with ribbons of violet, magenta, and electric blue light bending behind them" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
