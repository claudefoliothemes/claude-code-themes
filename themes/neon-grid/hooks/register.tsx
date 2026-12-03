import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'neon-grid'

const { theme, problems } = makeColors({
  label: 'Neon Grid',
  only: 'dark',
  roles: { accent: '#ff5fd2', danger: '#ff4f6d', success: '#5ff2c3', warning: '#ffcc4d', pro: '#5fd8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0e0618',
        'surface-1': '#150a22',
        'surface-2': '#1b0e2b',
        'surface-3': '#201233',
        'text-primary': '#f6e9ff',
        'text-secondary': '#d6bdf0',
        'text-muted': '#a98cc8',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0e0618', opacity: 0.5 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.4, layers: [{ wave: 'pink', drone: true, gain: 0.26, filter: { type: 'bandpass', hz: 180, to: 320 }, tremolo: { hz: 0.05, depth: 0.4 } }, { wave: 'sine', notes: ['A3', 'E4', 'A4', 'C5', 'E5'], scatter: 0.12, attack: 0.02, release: 0.9, gain: 0.14, filter: { type: 'lowpass', hz: 1800 } }, { wave: 'sine', notes: ['A2', 'E3'], scatter: 0.03, attack: 0.2, release: 2.2, gain: 0.16 }] }, cues: { click: { reverb: 0.35, layers: [{ wave: 'sine', notes: ['A4', 'C5', 'E5', 'G5', 'A5'], glide: -2, attack: 0.006, release: 0.4, gain: 0.3 }, { wave: 'sine', notes: ['A3', 'C4', 'E4', 'G4', 'A4'], attack: 0.01, release: 0.5, gain: 0.14 }] }, send: { reverb: 0.25, layers: [{ wave: 'sine', notes: ['E5', 'A5'], step: 0.08, attack: 0.004, release: 0.16, gain: 0.28 }] }, done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['A3', 'E4', 'A4'], step: 0.1, attack: 0.02, release: 1.3, gain: 0.18 }] }, ask: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'A5'], step: 0.1, attack: 0.005, release: 0.22, gain: 0.26 }] }, error: { reverb: 0.25, layers: [{ wave: 'sine', notes: ['A2'], glide: -6, attack: 0.01, release: 0.5, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="A retro synthwave scene: a yellow and pink striped sun behind dark mountains with cyan edges, over a glowing cyan and pink grid floor in perspective" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
