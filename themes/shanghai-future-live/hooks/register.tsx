import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'shanghai-future-live'

const { theme, problems } = makeColors({
  label: 'Future Shanghai Live',
  only: 'dark',
  roles: { accent: '#39e6ff', danger: '#ff5a7a', success: '#5fe0a0', warning: '#ffc34d', pro: '#ff5ac8' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b0822',
        'surface-1': '#100c2c',
        'surface-2': '#161136',
        'surface-3': '#1c1640',
        'text-primary': '#f1f0ff',
        'text-secondary': '#cfcbe8',
        'text-muted': '#9690bb',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0a0720', opacity: 0.42 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.6, layers: [{ wave: 'pink', drone: true, gain: 0.18, filter: { type: 'bandpass', hz: 90, to: 220 }, tremolo: { hz: 0.06, depth: 0.4 } }, { wave: 'sine', drone: true, notes: ['D2'], gain: 0.06 }, { wave: 'sine', notes: ['D5', 'F#5', 'A5', 'C#6', 'E6'], scatter: 0.04, attack: 0.02, release: 2.2, gain: 0.06 }] }, cues: { click: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A5', 'E6'], attack: 0.003, release: 0.3, gain: 0.16 }] }, send: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D5', 'A5', 'D6'], step: 0.06, attack: 0.003, release: 0.4, gain: 0.15 }] }, done: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['D5', 'F#5', 'A5', 'E6'], step: 0.11, attack: 0.004, release: 1.5, gain: 0.15 }] }, ask: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E6', 'A5', 'E6'], step: 0.13, attack: 0.003, release: 0.6, gain: 0.16 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="A futuristic Shanghai skyline at night across a river, with the Oriental Pearl Tower glowing violet, a gold tiered tower, a tall twisted glass tower with a cyan band of light, a blue tower with an opening at its top, neon-edged buildings, streaks of flying traffic, and reflections in the water" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
