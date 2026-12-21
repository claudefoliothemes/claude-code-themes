import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'watercolor-pines-live'

const { theme, problems } = makeColors({
  label: 'Watercolor Pines Live',
  only: 'light',
  roles: { accent: '#2f7a76', danger: '#c53a3a', success: '#2f7d4f', warning: '#a86a12', pro: '#5a5fb0' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#ebe6d9',
        'surface-1': '#f3efe4',
        'surface-2': '#faf8f1',
        'text-primary': '#22302f',
        'text-secondary': '#40504f',
        'text-muted': '#5d6b6a',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#f3efe4', opacity: 0.55 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.6, layers: [{ wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 300, to: 700 }, tremolo: { hz: 0.05, depth: 0.6 } }, { wave: 'sine', notes: ['E6', 'G6', 'E6', 'B6'], scatter: 0.05, glide: 3, attack: 0.01, release: 0.16, gain: 0.02 }, { wave: 'sine', notes: ['C5', 'E5', 'G5', 'B5', 'D6'], scatter: 0.024, attack: 0.05, release: 2.6, gain: 0.045 }] }, cues: { click: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['G5'], glide: -7, attack: 0.004, release: 0.5, gain: 0.14 }, { wave: 'pink', attack: 0.004, release: 0.2, gain: 0.06, filter: { type: 'bandpass', hz: 1200, to: 500 } }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E5', 'G5'], step: 0.08, attack: 0.004, release: 0.4, gain: 0.14 }] }, done: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.13, attack: 0.008, release: 1.6, gain: 0.12 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['E5', 'A5'], step: 0.2, attack: 0.008, release: 0.9, gain: 0.14 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['C4'], glide: -5, attack: 0.01, release: 0.5, gain: 0.24 }] } } }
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
    const still = <Svg source={SCENE} alt="A watercolor painting on cream paper of four rows of pine trees fading into white mist, pale blue-gray at the back and deep green in front, under a pale sun in a peach wash" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
