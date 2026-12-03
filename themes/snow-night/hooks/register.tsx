import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'snow-night'

const { theme, problems } = makeColors({
  label: 'Snow Night',
  only: 'dark',
  roles: { accent: '#9cc4ff', danger: '#ff7a7a', success: '#8ae0b4', warning: '#ffcc6a', pro: '#c8b4ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#09122a',
        'surface-1': '#0d1832',
        'surface-2': '#111e3a',
        'surface-3': '#152442',
        'text-primary': '#f2f6ff',
        'text-secondary': '#cfd9f0',
        'text-muted': '#97a4c4',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#081022', opacity: 0.45 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.4, layers: [{ wave: 'pink', drone: true, gain: 0.5, filter: { type: 'bandpass', hz: 260, to: 600 }, tremolo: { hz: 0.06, depth: 0.5 } }, { wave: 'pink', drone: true, gain: 0.1, filter: { type: 'bandpass', hz: 1800, to: 2600 }, tremolo: { hz: 0.11, depth: 0.5 } }, { wave: 'sine', notes: ['E5', 'G5', 'B5', 'D6'], scatter: 0.03, attack: 0.004, release: 1.1, gain: 0.1 }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'pink', attack: 0.03, release: 0.3, gain: 0.26, filter: { type: 'bandpass', hz: 900 } }, { wave: 'sine', notes: ['E5', 'G5', 'A5', 'B5', 'D6'], attack: 0.004, release: 0.5, gain: 0.14 }] }, send: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['G5', 'D6'], step: 0.1, attack: 0.004, release: 0.4, gain: 0.2 }] }, done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['G4', 'D5', 'B5'], step: 0.12, attack: 0.004, release: 1.4, gain: 0.16 }] }, ask: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['B5', 'E6'], step: 0.18, attack: 0.004, release: 0.7, gain: 0.18 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['G3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="A snowy night scene with a full moon, dark pines on blue-white hills, a small cabin with a glowing window, and falling snow" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
