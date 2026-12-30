import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'gothic-snowfall-live'

const { theme, problems } = makeColors({
  label: 'Gothic Snowfall Live',
  only: 'dark',
  roles: { accent: '#f2b866', danger: '#ff6b78', success: '#6fd3a4', warning: '#ffd98a', pro: '#b79cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#070a14',
        'surface-1': '#0b0f1c',
        'surface-2': '#111626',
        'surface-3': '#181e31',
        'text-primary': '#f1f4fb',
        'text-secondary': '#cbd2e3',
        'text-muted': '#949db5',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#05070f', opacity: 0.34 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.9, layers: [{ wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 240, to: 620 }, tremolo: { hz: 0.06, depth: 0.65 } }, { wave: 'sine', drone: true, notes: ['D2'], gain: 0.045, tremolo: { hz: 0.04, depth: 0.5 } }, { wave: 'sine', notes: ['D4', 'A4', 'D5'], scatter: 0.012, attack: 0.006, release: 5, gain: 0.05 }] }, cues: { click: { reverb: 0.8, layers: [{ wave: 'pink', attack: 0.01, release: 0.5, gain: 0.1, filter: { type: 'bandpass', hz: 900, to: 400 } }, { wave: 'sine', notes: ['D4'], attack: 0.004, release: 2.4, gain: 0.12 }] }, send: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['A4', 'D5'], step: 0.09, attack: 0.004, release: 0.8, gain: 0.13 }] }, done: { reverb: 0.9, layers: [{ wave: 'sine', notes: ['D4', 'F4', 'A4', 'D5'], step: 0.16, attack: 0.006, release: 2.4, gain: 0.12 }] }, ask: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['A4', 'C5'], step: 0.22, attack: 0.005, release: 1.2, gain: 0.14 }] }, error: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.8, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="A gothic cathedral with two spires, glowing amber windows, and a rose window on a snowy night, and at the left a bare tree with three ravens in front of a full moon, an iron fence, and a lit street lamp" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
