import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'stained-glass-live'

const { theme, problems } = makeColors({
  label: 'Stained Glass Live',
  only: 'dark',
  roles: { accent: '#8fa6ff', danger: '#ff6f78', success: '#6fd3a4', warning: '#f4c262', pro: '#c795ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0c0c15',
        'surface-1': '#11111c',
        'surface-2': '#171725',
        'surface-3': '#1e1e2f',
        'text-primary': '#f4f1f6',
        'text-secondary': '#d0ccda',
        'text-muted': '#9b97ad',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0a0a12', opacity: 0.34 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.95, layers: [{ wave: 'pink', drone: true, gain: 0.14, filter: { type: 'lowpass', hz: 180, to: 320 }, tremolo: { hz: 0.05, depth: 0.5 } }, { wave: 'triangle', notes: ['D2', 'A2', 'D3'], scatter: 0.016, attack: 1.2, release: 4, gain: 0.09 }, { wave: 'sine', notes: ['F4', 'A4', 'C5', 'D5'], scatter: 0.014, attack: 0.9, release: 3.6, gain: 0.05 }] }, cues: { click: { reverb: 0.95, layers: [{ wave: 'sine', notes: ['D5', 'A5'], step: 0.05, attack: 0.004, release: 1.6, gain: 0.12 }] }, send: { reverb: 0.9, layers: [{ wave: 'sine', notes: ['A4'], glide: 5, attack: 0.01, release: 0.6, gain: 0.14 }] }, done: { reverb: 0.95, layers: [{ wave: 'triangle', notes: ['D4', 'F4', 'A4', 'D5'], step: 0.14, attack: 0.02, release: 2, gain: 0.12 }] }, ask: { reverb: 0.9, layers: [{ wave: 'triangle', notes: ['A4', 'C5'], step: 0.2, attack: 0.01, release: 1.2, gain: 0.13 }] }, error: { reverb: 0.8, layers: [{ wave: 'triangle', notes: ['D2', 'G#2'], attack: 0.02, release: 1, gain: 0.22 }] } } }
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
    const still = <Svg source={SCENE} alt="A dark gothic stone hall with two tall stained glass windows and a rose window, shafts of violet and blue light falling across the wall, rows of lit candles, and the colors mirrored on the floor" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
