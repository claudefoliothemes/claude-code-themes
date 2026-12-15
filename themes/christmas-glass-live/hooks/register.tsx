import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'christmas-glass-live'

const { theme, problems } = makeColors({
  label: 'Christmas Glass Live',
  only: 'dark',
  roles: { accent: '#ffd06b', danger: '#ff7474', success: '#6fd98c', warning: '#ffc46b', pro: '#a9b4ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a0e20',
        'surface-1': '#0f1429',
        'surface-2': '#151b33',
        'surface-3': '#1b223d',
        'text-primary': '#f5f3ea',
        'text-secondary': '#d3d4dc',
        'text-muted': '#989db3',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#070a1a', opacity: 0.46 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.9, layers: [{ wave: 'sine', drone: true, notes: ['G2'], gain: 0.045 }, { wave: 'pink', drone: true, gain: 0.07, filter: { type: 'bandpass', hz: 240, to: 560 }, tremolo: { hz: 0.05, depth: 0.5 } }, { wave: 'sine', notes: ['G4', 'B4', 'D5', 'G5', 'A5', 'B5'], scatter: 0.016, attack: 0.004, release: 4, gain: 0.06 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D6', 'G6'], attack: 0.003, release: 0.7, gain: 0.13 }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['G5', 'B5', 'D6'], step: 0.08, attack: 0.003, release: 0.7, gain: 0.15 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['D6', 'B5', 'A5', 'G5'], step: 0.16, attack: 0.004, release: 2, gain: 0.14 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['B5', 'D6'], step: 0.2, attack: 0.004, release: 0.9, gain: 0.15 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="A stained glass window of a Christmas night: a green tree with colored ornaments and a glowing gold star, presents, snowy hills, and a small brick church, under a sky of blue and violet panes, inside a red, green, and gold border" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
