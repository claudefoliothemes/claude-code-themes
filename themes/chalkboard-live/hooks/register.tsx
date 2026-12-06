import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'chalkboard-live'

const { theme, problems } = makeColors({
  label: 'Chalkboard Live',
  only: 'dark',
  roles: { accent: '#f8dc72', danger: '#ff7a8a', success: '#8fe0a8', warning: '#ffc56b', pro: '#8cccf8' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0e1a15',
        'surface-1': '#13211b',
        'surface-2': '#182821',
        'surface-3': '#1d2f27',
        'text-primary': '#f1f3ec',
        'text-secondary': '#cdd6cc',
        'text-muted': '#93a39a',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0c1712', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.5, layers: [{ wave: 'pink', drone: true, gain: 0.18, filter: { type: 'bandpass', hz: 180, to: 360 }, tremolo: { hz: 0.05, depth: 0.4 } }, { wave: 'pink', scatter: 0.2, attack: 0.002, release: 0.05, gain: 0.07, filter: { type: 'bandpass', hz: 3000 } }, { wave: 'sine', notes: ['C5', 'E5', 'G5', 'B5'], scatter: 0.03, attack: 0.004, release: 1.4, gain: 0.07 }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'pink', attack: 0.002, release: 0.09, gain: 0.26, filter: { type: 'bandpass', hz: 2600 } }, { wave: 'sine', notes: ['E5', 'G5', 'B5'], attack: 0.004, release: 0.4, gain: 0.14 }] }, send: { reverb: 0.3, layers: [{ wave: 'pink', attack: 0.002, release: 0.06, gain: 0.22, filter: { type: 'bandpass', hz: 3200 } }, { wave: 'sine', notes: ['G5', 'C6'], step: 0.08, attack: 0.003, release: 0.3, gain: 0.16 }] }, done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.11, attack: 0.004, release: 1.3, gain: 0.15 }] }, ask: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['B5', 'E6'], step: 0.16, attack: 0.003, release: 0.6, gain: 0.17 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['C4'], glide: -5, attack: 0.01, release: 0.5, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="A dark green chalkboard in a wooden frame with chalk drawings: a yellow sun with dashed planet orbits, a white rocket with pink fins, a pink wave on a graph, a blue triangle, a yellow circle, a cube, small stars, and chalk sticks and an eraser in the tray" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
