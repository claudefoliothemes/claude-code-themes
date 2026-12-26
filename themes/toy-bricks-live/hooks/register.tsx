import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'toy-bricks-live'

const { theme, problems } = makeColors({
  label: 'Toy Bricks Live',
  only: 'dark',
  roles: { accent: '#ffc21f', danger: '#ff5a4d', success: '#4fd17a', warning: '#ffb23e', pro: '#5aa9ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#070b16',
        'surface-1': '#0b101e',
        'surface-2': '#111728',
        'surface-3': '#182034',
        'text-primary': '#f4f6fb',
        'text-secondary': '#cdd3e2',
        'text-muted': '#949cb3',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#04070f', opacity: 0.28 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.35, layers: [{ wave: 'pink', drone: true, gain: 0.16, filter: { type: 'lowpass', hz: 300, to: 720 }, tremolo: { hz: 0.11, depth: 0.7 } }, { wave: 'pink', scatter: 0.12, attack: 0.001, release: 0.03, gain: 0.05, filter: { type: 'bandpass', hz: 3200, to: 1700 } }, { wave: 'triangle', notes: ['C5', 'E5', 'G5', 'A5', 'C6'], scatter: 0.03, attack: 0.002, release: 0.7, gain: 0.045 }] }, cues: { click: { reverb: 0.15, layers: [{ wave: 'pink', filter: { type: 'bandpass', hz: 3400, to: 1500 }, attack: 0.001, release: 0.035, gain: 0.34 }, { wave: 'triangle', notes: ['C6'], attack: 0.001, release: 0.12, gain: 0.08 }] }, send: { reverb: 0.2, layers: [{ wave: 'pink', filter: { type: 'bandpass', hz: 3000, to: 1600 }, attack: 0.001, release: 0.03, gain: 0.22 }, { wave: 'triangle', notes: ['E5', 'G5'], step: 0.07, attack: 0.001, release: 0.2, gain: 0.12 }] }, done: { reverb: 0.35, layers: [{ wave: 'triangle', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.1, attack: 0.001, release: 0.6, gain: 0.14 }] }, ask: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['G5', 'C6'], step: 0.17, attack: 0.001, release: 0.5, gain: 0.13 }] }, error: { reverb: 0.2, layers: [{ wave: 'triangle', notes: ['C3'], glide: -5, attack: 0.004, release: 0.5, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="A seaside at dusk made of small round plastic studs: an orange and yellow sun over the sea with a sailboat at the left, a red and white lighthouse on gray rocks at the right, stepped blue waves along the bottom, and stars in a dark blue sky" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
