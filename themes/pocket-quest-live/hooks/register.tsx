import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'pocket-quest-live'

const { theme, problems } = makeColors({
  label: 'Pocket Quest Live',
  only: 'dark',
  roles: { accent: '#a8d05a', danger: '#ff7a6b', success: '#6fd98a', warning: '#e8d45c', pro: '#7fd0c0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#09160f',
        'surface-1': '#0e1f15',
        'surface-2': '#13281c',
        'surface-3': '#193224',
        'text-primary': '#eef6dc',
        'text-secondary': '#c9d9b4',
        'text-muted': '#96ab86',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#08140d', opacity: 0.42 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.25, layers: [{ wave: 'square', notes: ['C5', 'E5', 'G5', 'A5', 'G5', 'E5'], scatter: 0.09, attack: 0.004, release: 0.16, gain: 0.02, filter: { type: 'lowpass', hz: 1800 } }, { wave: 'triangle', notes: ['C3', 'G3'], scatter: 0.05, attack: 0.006, release: 0.35, gain: 0.05 }] }, cues: { click: { reverb: 0.2, layers: [{ wave: 'square', notes: ['B5', 'E6'], step: 0.07, attack: 0.002, release: 0.22, gain: 0.05, filter: { type: 'lowpass', hz: 2600 } }] }, send: { reverb: 0.2, layers: [{ wave: 'square', notes: ['E5', 'A5'], step: 0.05, attack: 0.002, release: 0.14, gain: 0.05, filter: { type: 'lowpass', hz: 2400 } }] }, done: { reverb: 0.3, layers: [{ wave: 'square', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.08, attack: 0.002, release: 0.25, gain: 0.05, filter: { type: 'lowpass', hz: 2600 } }] }, ask: { reverb: 0.3, layers: [{ wave: 'square', notes: ['G5', 'C6'], step: 0.14, attack: 0.002, release: 0.2, gain: 0.05, filter: { type: 'lowpass', hz: 2400 } }] }, error: { reverb: 0.2, layers: [{ wave: 'square', notes: ['E4', 'C4'], step: 0.1, attack: 0.002, release: 0.25, gain: 0.06, filter: { type: 'lowpass', hz: 1400 } }] } } }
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
    const still = <Svg source={SCENE} alt="A night scene in four shades of green like an old handheld game: a hooded explorer jumping over a rock beside a row of coins, with a castle, mountains, a big moon, three hearts, and a coin counter" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
