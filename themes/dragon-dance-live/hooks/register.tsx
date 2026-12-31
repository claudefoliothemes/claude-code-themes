import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'dragon-dance-live'

const { theme, problems } = makeColors({
  label: 'Dragon Dance Live',
  only: 'dark',
  roles: { accent: '#ffb347', danger: '#ff6b6b', success: '#6fd3a4', warning: '#ffd27a', pro: '#ff9ab8' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0e080c',
        'surface-1': '#150d12',
        'surface-2': '#1c1219',
        'surface-3': '#251922',
        'text-primary': '#fbf1ea',
        'text-secondary': '#e0cfd0',
        'text-muted': '#ab979c',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0a0408', opacity: 0.34 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.6, layers: [{ wave: 'pink', drone: true, gain: 0.1, filter: { type: 'bandpass', hz: 500, to: 1100 }, tremolo: { hz: 0.09, depth: 0.5 } }, { wave: 'sine', notes: ['D2', 'D2', 'A2'], scatter: 0.8, glide: -3, attack: 0.004, release: 0.45, gain: 0.08 }, { wave: 'sine', notes: ['A4', 'D5'], scatter: 0.02, attack: 0.004, release: 3.2, gain: 0.03 }, { wave: 'pink', scatter: 0.35, attack: 0.001, release: 0.04, gain: 0.02, filter: { type: 'bandpass', hz: 2400, to: 1500 } }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'pink', attack: 0.001, release: 0.09, gain: 0.13, filter: { type: 'bandpass', hz: 2600, to: 900 } }, { wave: 'sine', notes: ['D3'], glide: -4, attack: 0.003, release: 0.4, gain: 0.15 }] }, send: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['A4', 'D5'], step: 0.08, attack: 0.003, release: 0.6, gain: 0.13 }] }, done: { reverb: 0.8, layers: [{ wave: 'triangle', notes: ['D4', 'F#4', 'A4', 'D5'], step: 0.12, attack: 0.003, release: 1.8, gain: 0.12 }] }, ask: { reverb: 0.7, layers: [{ wave: 'triangle', notes: ['E5', 'A5'], step: 0.2, attack: 0.003, release: 1, gain: 0.13 }] }, error: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.8, gain: 0.25 }] } } }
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
    const still = <Svg source={SCENE} alt="A street at night on Lunar New Year: at the left a shopfront with two big red lanterns, a round window with a red paper-cut goat, a string of firecrackers, and a table with oranges and a teapot, and at the right a gold and red dragon with a big round eye held up on poles by dancers, under strings of red lanterns, plum blossoms, and fireworks over the roofs" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
