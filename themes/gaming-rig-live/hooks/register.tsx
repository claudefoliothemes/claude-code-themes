import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'gaming-rig-live'

const { theme, problems } = makeColors({
  label: 'Gaming Rig Live',
  only: 'dark',
  roles: { accent: '#ff7ad9', danger: '#ff6b7f', success: '#5fe0b8', warning: '#ffc46b', pro: '#8fb4ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a0a12',
        'surface-1': '#0f0f19',
        'surface-2': '#151521',
        'surface-3': '#1c1c2b',
        'text-primary': '#f5f2fa',
        'text-secondary': '#d0cce0',
        'text-muted': '#9a96b2',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#07070d', opacity: 0.28 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.3, layers: [{ wave: 'pink', drone: true, gain: 0.24, filter: { type: 'bandpass', hz: 240, to: 320 }, tremolo: { hz: 0.08, depth: 0.25 } }, { wave: 'pink', drone: true, gain: 0.05, filter: { type: 'bandpass', hz: 1500, to: 1900 }, tremolo: { hz: 0.6, depth: 0.5 } }, { wave: 'sine', drone: true, notes: ['F#2'], gain: 0.025, tremolo: { hz: 0.13, depth: 0.3 } }, { wave: 'sine', notes: ['F#5', 'A5', 'C#6'], glide: 5, scatter: 0.02, attack: 0.004, release: 0.12, gain: 0.03 }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'pink', filter: { type: 'bandpass', hz: 300, to: 1500 }, attack: 0.12, release: 0.6, gain: 0.26 }, { wave: 'sine', notes: ['F#3'], glide: 7, attack: 0.02, release: 0.5, gain: 0.12 }] }, send: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['C#5', 'F#5'], step: 0.05, attack: 0.002, release: 0.16, gain: 0.12 }] }, done: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['F#4', 'A4', 'C#5', 'F#5'], step: 0.08, attack: 0.002, release: 0.5, gain: 0.13 }] }, ask: { reverb: 0.35, layers: [{ wave: 'triangle', notes: ['C#5', 'G#5'], step: 0.14, attack: 0.003, release: 0.4, gain: 0.13 }] }, error: { reverb: 0.25, layers: [{ wave: 'triangle', notes: ['F#2'], glide: -7, attack: 0.004, release: 0.6, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="The inside of a gaming PC through glass: three fans glowing cyan and pink, a lit pink coolant pipe, a graphics card with three fans, four glowing memory sticks, a tank of pink coolant, and a round pump" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
