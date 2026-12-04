import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'lofi-rain-live'

const { theme, problems } = makeColors({
  label: 'Lofi Rain Live',
  only: 'dark',
  roles: { accent: '#f2a65a', danger: '#ff6b7d', success: '#7fd8c0', warning: '#ffd27a', pro: '#d48bd8' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0d0e1a',
        'surface-1': '#121320',
        'surface-2': '#171827',
        'surface-3': '#1c1d2e',
        'text-primary': '#f1ecf4',
        'text-secondary': '#cfc8d8',
        'text-muted': '#9b94aa',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0b0c16', opacity: 0.45 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.3, layers: [{ wave: 'pink', drone: true, gain: 0.4, filter: { type: 'bandpass', hz: 1400, to: 3200 }, tremolo: { hz: 0.11, depth: 0.25 } }, { wave: 'pink', drone: true, gain: 0.22, filter: { type: 'bandpass', hz: 300, to: 600 }, tremolo: { hz: 0.06, depth: 0.4 } }, { wave: 'sine', notes: ['D4', 'F4', 'A4', 'C5', 'E5'], scatter: 0.05, attack: 0.02, release: 1.3, gain: 0.1, filter: { type: 'lowpass', hz: 1600 } }, { wave: 'sine', notes: ['D3', 'A3'], scatter: 0.02, attack: 0.2, release: 2.2, gain: 0.1 }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'pink', attack: 0.002, release: 0.1, gain: 0.2, filter: { type: 'bandpass', hz: 2600 } }, { wave: 'sine', notes: ['A4', 'C5', 'E5', 'F5'], attack: 0.006, release: 0.5, gain: 0.16 }] }, send: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['A4', 'D5'], step: 0.09, attack: 0.006, release: 0.4, gain: 0.2 }] }, done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D4', 'A4', 'C5', 'E5'], step: 0.12, attack: 0.01, release: 1.4, gain: 0.16 }] }, ask: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['E5', 'C5', 'E5'], step: 0.14, attack: 0.006, release: 0.6, gain: 0.17 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="A dark window at night covered in raindrops and running drops with thin trails, in front of blurred round city lights in amber, red, teal, and pink over a misty glow" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
