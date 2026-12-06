import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'kyoto-live'

const { theme, problems } = makeColors({
  label: 'Kyoto Live',
  only: 'dark',
  roles: { accent: '#ff8fa3', danger: '#ff5a5a', success: '#8fd6a0', warning: '#ffc56b', pro: '#9db8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1c1218',
        'surface-1': '#231720',
        'surface-2': '#2a1c28',
        'surface-3': '#312130',
        'text-primary': '#f8eef0',
        'text-secondary': '#dcc8d0',
        'text-muted': '#aa94a2',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#1a1016', opacity: 0.45 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.6, layers: [{ wave: 'pink', drone: true, gain: 0.28, filter: { type: 'bandpass', hz: 320, to: 800 }, tremolo: { hz: 0.06, depth: 0.55 } }, { wave: 'sine', notes: ['D4', 'E4', 'G4', 'A4', 'B4', 'D5', 'E5'], scatter: 0.05, attack: 0.003, release: 1.4, gain: 0.11 }, { wave: 'sine', notes: ['D3'], scatter: 0.012, attack: 0.01, release: 4, gain: 0.12 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'E5', 'G5', 'A5', 'B5'], glide: -1, attack: 0.003, release: 0.7, gain: 0.2 }, { wave: 'pink', attack: 0.02, release: 0.25, gain: 0.12, filter: { type: 'bandpass', hz: 1500 } }] }, send: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A4', 'D5', 'E5'], step: 0.08, attack: 0.003, release: 0.5, gain: 0.18 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['D3'], attack: 0.01, release: 3, gain: 0.2 }, { wave: 'sine', notes: ['A4', 'D5'], step: 0.15, attack: 0.004, release: 1.4, gain: 0.12 }] }, ask: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['B4', 'E5'], step: 0.2, attack: 0.003, release: 0.9, gain: 0.17 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="A stone-paved lane in Kyoto at sunset between wooden townhouses with tiled roofs and paper lanterns, a five-story pagoda against an orange and blue sky, pink weeping cherry blossom at the top left, a person in a white kimono with a red paper umbrella walking away, and petals falling" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
