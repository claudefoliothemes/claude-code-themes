import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'snowy-morning-live'

const { theme, problems } = makeColors({
  label: 'Snowy Morning Live',
  only: 'light',
  roles: { accent: '#2b6f8f', danger: '#c0392b', success: '#2f7d5a', warning: '#a06a10', pro: '#6b56b8' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#e9f0f8',
        'surface-1': '#f3f7fc',
        'surface-2': '#fbfdff',
        'text-primary': '#172230',
        'text-secondary': '#33435a',
        'text-muted': '#56657a',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#f3f7fc', opacity: 0.34 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.6, layers: [{ wave: 'pink', drone: true, gain: 0.12, filter: { type: 'bandpass', hz: 300, to: 720 }, tremolo: { hz: 0.09, depth: 0.65 } }, { wave: 'sine', notes: ['E6', 'G6', 'B6', 'D7'], scatter: 0.03, attack: 0.004, release: 1.2, gain: 0.028 }, { wave: 'sine', notes: ['E4', 'G4', 'B4', 'D5', 'E5'], scatter: 0.015, attack: 0.08, release: 3.5, gain: 0.05 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'pink', filter: { type: 'bandpass', hz: 900, to: 300 }, attack: 0.004, release: 0.35, gain: 0.14 }, { wave: 'sine', notes: ['B5'], glide: -5, attack: 0.002, release: 0.3, gain: 0.1 }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E5', 'G5', 'B5'], step: 0.08, attack: 0.004, release: 0.6, gain: 0.14 }] }, done: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['E5', 'G5', 'B5', 'E6'], step: 0.13, attack: 0.008, release: 1.8, gain: 0.13 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['G5', 'B5'], step: 0.2, attack: 0.004, release: 0.9, gain: 0.15 }] }, error: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['E3'], glide: -4, attack: 0.006, release: 0.7, gain: 0.24 }] } } }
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
    const still = <Svg source={SCENE} alt="A bright snowy landscape in white and pale blue: snow-covered pines on the left, rolling snowfields with blue shadows, pale mountains under a low sun, falling snowflakes, and a small log cabin with a glowing window and chimney smoke on the right" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
