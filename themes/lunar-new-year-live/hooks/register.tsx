import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'lunar-new-year-live'

const { theme, problems } = makeColors({
  label: 'Lunar New Year Live',
  only: 'dark',
  roles: { accent: '#f0b040', danger: '#ff7a6a', success: '#7fd6a0', warning: '#f5c35a', pro: '#f29ab0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#12050a',
        'surface-1': '#1a080d',
        'surface-2': '#230c12',
        'surface-3': '#2e1118',
        'text-primary': '#fbf0e4',
        'text-secondary': '#e2cdbf',
        'text-muted': '#b39a8f',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0c0204', opacity: 0.3 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.5, layers: [{ wave: 'pink', drone: true, gain: 0.1, filter: { type: 'bandpass', hz: 300, to: 620 }, tremolo: { hz: 0.07, depth: 0.5 } }, { wave: 'triangle', notes: ['D5', 'E5', 'G5', 'A5', 'B5', 'D6'], scatter: 0.05, attack: 0.002, release: 1.6, gain: 0.05 }, { wave: 'pink', scatter: 0.35, attack: 0.001, release: 0.05, gain: 0.045, filter: { type: 'bandpass', hz: 1900, to: 800 } }] }, cues: { click: { reverb: 0.35, layers: [{ wave: 'pink', filter: { type: 'bandpass', hz: 2400, to: 700 }, attack: 0.001, release: 0.09, gain: 0.28 }, { wave: 'triangle', notes: ['D6'], attack: 0.001, release: 0.4, gain: 0.08 }] }, send: { reverb: 0.35, layers: [{ wave: 'triangle', notes: ['G5', 'A5', 'D6'], step: 0.06, attack: 0.002, release: 0.3, gain: 0.12 }] }, done: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['D5', 'E5', 'G5', 'A5', 'D6'], step: 0.09, attack: 0.002, release: 1.1, gain: 0.13 }] }, ask: { reverb: 0.45, layers: [{ wave: 'triangle', notes: ['A5', 'D6'], step: 0.18, attack: 0.002, release: 0.8, gain: 0.13 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -3, attack: 0.004, release: 0.9, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="Layered red and gold paper-cut art for Lunar New Year: three red lanterns, a cream goat with a gold horn on a hill, a pagoda with lit doors, plum blossoms, gold-edged clouds, and rows of round waves" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
