import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'christmas-eve-live'

const { theme, problems } = makeColors({
  label: 'Christmas Eve Live',
  only: 'dark',
  roles: { accent: '#ff7a5c', danger: '#ff5a5f', success: '#5fd38a', warning: '#ffd166', pro: '#c8a6ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#201319',
        'surface-1': '#27181f',
        'surface-2': '#2e1d25',
        'surface-3': '#35222b',
        'text-primary': '#fbf0e8',
        'text-secondary': '#e2d0cc',
        'text-muted': '#ae9a9a',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#1f1218', opacity: 0.46 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.35, layers: [{ wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 220, to: 480 }, tremolo: { hz: 0.13, depth: 0.5 } }, { wave: 'pink', scatter: 3.2, attack: 0.001, release: 0.04, gain: 0.2, filter: { type: 'highpass', hz: 2400 } }, { wave: 'pink', scatter: 0.5, attack: 0.002, release: 0.12, gain: 0.16, filter: { type: 'bandpass', hz: 900, to: 1800 } }, { wave: 'sine', notes: ['E6', 'G6', 'A6', 'C7', 'D7'], scatter: 0.05, attack: 0.002, release: 1.6, gain: 0.035 }] }, cues: { click: { reverb: 0.6, layers: [{ wave: 'pink', attack: 0.004, release: 0.5, gain: 0.2, filter: { type: 'bandpass', hz: 500, to: 1600 } }, { wave: 'sine', notes: ['E6', 'G6', 'C7'], step: 0.05, attack: 0.002, release: 0.9, gain: 0.11 }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['G5', 'C6'], step: 0.08, attack: 0.002, release: 0.6, gain: 0.15 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'C6', 'E6'], step: 0.12, attack: 0.003, release: 1.8, gain: 0.13 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['E6', 'C6'], step: 0.2, attack: 0.002, release: 0.9, gain: 0.14 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['C3'], glide: -5, attack: 0.01, release: 0.5, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="A pixel-art living room on Christmas Eve: a brick fireplace with a fire, stockings, and a wreath, a cat asleep on a red rug, a snowy window, a lit Christmas tree with presents, and colored lights along the ceiling" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
