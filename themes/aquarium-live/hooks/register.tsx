import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'aquarium-live'

const { theme, problems } = makeColors({
  label: 'Aquarium Live',
  only: 'dark',
  roles: { accent: '#4fd0e0', danger: '#ff6b7d', success: '#6fe0a8', warning: '#ffd166', pro: '#b79bff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#061c30',
        'surface-1': '#0a2339',
        'surface-2': '#0e2a42',
        'surface-3': '#12314b',
        'text-primary': '#eaf7fb',
        'text-secondary': '#c2dde8',
        'text-muted': '#8cafc0',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#041a2c', opacity: 0.45 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.6, layers: [{ wave: 'pink', drone: true, gain: 0.36, filter: { type: 'lowpass', hz: 260, to: 420 }, tremolo: { hz: 0.07, depth: 0.4 } }, { wave: 'sine', notes: ['C6', 'E6', 'G6', 'A6', 'C7'], scatter: 0.25, attack: 0.004, release: 0.07, glide: 6, gain: 0.05 }, { wave: 'sine', notes: ['C3', 'G3'], scatter: 0.02, attack: 0.5, release: 3, gain: 0.1 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5'], glide: 9, attack: 0.004, release: 0.18, gain: 0.24 }] }, send: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['G4', 'C5', 'E5'], step: 0.06, glide: 5, attack: 0.004, release: 0.14, gain: 0.2 }] }, done: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['C4', 'G4', 'C5', 'E5'], step: 0.13, attack: 0.01, release: 1.5, gain: 0.15 }] }, ask: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E5', 'G5'], step: 0.16, glide: 4, attack: 0.004, release: 0.4, gain: 0.18 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['C3'], glide: -6, attack: 0.01, release: 0.6, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="An underwater reef scene in blue with slanting shafts of light, colorful fish with white bars, pink, orange, and purple coral mounds, tall green sea grass, rising bubbles, and pale sand with rippling light" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
