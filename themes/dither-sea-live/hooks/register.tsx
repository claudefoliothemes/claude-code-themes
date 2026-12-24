import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'dither-sea-live'

const { theme, problems } = makeColors({
  label: 'Dither Sea Live',
  only: 'dark',
  roles: { accent: '#ffbd78', danger: '#ff7a8a', success: '#7fdcb8', warning: '#ffd58a', pro: '#8fb0ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a0d22',
        'surface-1': '#0e122c',
        'surface-2': '#131838',
        'surface-3': '#192046',
        'text-primary': '#f4f0e6',
        'text-secondary': '#ccd3ee',
        'text-muted': '#95a0c8',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#090b1d', opacity: 0.38 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.6, layers: [{ wave: 'pink', drone: true, gain: 0.3, filter: { type: 'lowpass', hz: 260, to: 620 }, tremolo: { hz: 0.09, depth: 0.75 } }, { wave: 'pink', drone: true, gain: 0.12, filter: { type: 'bandpass', hz: 900, to: 1500 }, tremolo: { hz: 0.06, depth: 0.9 } }, { wave: 'triangle', notes: ['E2'], scatter: 0.006, attack: 0.5, release: 3.2, gain: 0.06 }] }, cues: { click: { reverb: 0.4, layers: [{ wave: 'square', notes: ['E5'], glide: 7, attack: 0.002, release: 0.12, gain: 0.07 }] }, send: { reverb: 0.4, layers: [{ wave: 'square', notes: ['B4', 'E5'], step: 0.07, attack: 0.002, release: 0.12, gain: 0.07 }] }, done: { reverb: 0.6, layers: [{ wave: 'triangle', notes: ['E4', 'B4', 'E5', 'G#5'], step: 0.1, attack: 0.004, release: 0.7, gain: 0.13 }] }, ask: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['B4', 'F#5'], step: 0.16, attack: 0.004, release: 0.5, gain: 0.14 }] }, error: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['E2'], glide: -5, attack: 0.008, release: 0.8, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="A dithered pixel sea at night in blue inks, with a striped lighthouse throwing a beam of dots across the sky, a huge apricot moon behind drifting cloud, a small sailboat, and rolling waves" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
