import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'rune-stones-live'

const { theme, problems } = makeColors({
  label: 'Rune Stones Live',
  only: 'dark',
  roles: { accent: '#48f2e6', danger: '#ff6b7a', success: '#7fe0a0', warning: '#ffcf6b', pro: '#a8b4ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#07101a',
        'surface-1': '#0b1622',
        'surface-2': '#101d2b',
        'surface-3': '#152434',
        'text-primary': '#eaf6f6',
        'text-secondary': '#c2d6d8',
        'text-muted': '#8aa3a8',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#060d14', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.7, layers: [{ wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 200, to: 520 }, tremolo: { hz: 0.07, depth: 0.55 } }, { wave: 'sine', drone: true, notes: ['E2'], gain: 0.07 }, { wave: 'sine', notes: ['E5', 'G5', 'B5', 'D6'], scatter: 0.03, attack: 0.05, release: 3, gain: 0.06 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['B5', 'E6'], attack: 0.004, release: 0.5, gain: 0.15 }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E5', 'B5'], step: 0.09, attack: 0.004, release: 0.6, gain: 0.15 }] }, done: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['E5', 'G5', 'B5', 'E6'], step: 0.13, attack: 0.005, release: 1.8, gain: 0.14 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['D6', 'B5', 'D6'], step: 0.15, attack: 0.004, release: 0.7, gain: 0.15 }] }, error: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E3'], glide: -4, attack: 0.01, release: 0.8, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="Five dark standing stones on a misty moor at night under a full moon, each carved with a column of glowing blue-green runes" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
