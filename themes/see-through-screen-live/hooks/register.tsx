import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'see-through-screen-live'

const { theme, problems } = makeColors({
  label: 'See-Through Screen Live',
  only: 'dark',
  roles: { accent: '#8fb8ff', danger: '#ff7a6e', success: '#5fdc9a', warning: '#f0b45a', pro: '#b9a5ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0d0f15',
        'surface-1': '#12151c',
        'surface-2': '#181b24',
        'surface-3': '#1f232e',
        'text-primary': '#f2f4f8',
        'text-secondary': '#cdd2dd',
        'text-muted': '#969dad',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0b0d12', opacity: 0.3 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.25, layers: [{ wave: 'sine', drone: true, notes: ['B1'], gain: 0.05, tremolo: { hz: 0.11, depth: 0.4 } }, { wave: 'triangle', drone: true, notes: ['B2'], gain: 0.012, tremolo: { hz: 0.07, depth: 0.6 } }, { wave: 'pink', drone: true, gain: 0.08, filter: { type: 'bandpass', hz: 700, to: 900 }, tremolo: { hz: 0.05, depth: 0.4 } }, { wave: 'pink', scatter: 0.012, attack: 0.001, release: 0.02, gain: 0.12, filter: { type: 'bandpass', hz: 3200, to: 2200 } }] }, cues: { click: { reverb: 0.15, layers: [{ wave: 'pink', filter: { type: 'bandpass', hz: 2800, to: 900 }, attack: 0.001, release: 0.05, gain: 0.3 }, { wave: 'sine', notes: ['B2'], glide: -7, attack: 0.001, release: 0.12, gain: 0.2 }] }, send: { reverb: 0.2, layers: [{ wave: 'triangle', notes: ['F#5', 'B5'], step: 0.05, attack: 0.002, release: 0.12, gain: 0.11 }] }, done: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['B4', 'D#5', 'F#5', 'B5'], step: 0.09, attack: 0.002, release: 0.4, gain: 0.13 }] }, ask: { reverb: 0.25, layers: [{ wave: 'triangle', notes: ['F#5', 'C#6'], step: 0.15, attack: 0.003, release: 0.35, gain: 0.13 }] }, error: { reverb: 0.2, layers: [{ wave: 'triangle', notes: ['B2', 'B2'], step: 0.16, attack: 0.004, release: 0.2, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="The inside of a monitor on brushed steel: an amber power board with capacitors, a coil, and a yellow transformer at the left, a green circuit board with chips and ports at the right, colored wires between them, gold ribbon cables, and two speakers" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
