import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'pixel-camp-live'

const { theme, problems } = makeColors({
  label: 'Pixel Camp Live',
  only: 'dark',
  roles: { accent: '#f2a65a', danger: '#e67e80', success: '#83c092', warning: '#dbbc7f', pro: '#d699b6' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#151d23',
        'surface-1': '#1a242b',
        'surface-2': '#1f2b32',
        'surface-3': '#243239',
        'text-primary': '#efe6d0',
        'text-secondary': '#d0c7ae',
        'text-muted': '#a0aaa4',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#131b21', opacity: 0.44 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.3, layers: [{ wave: 'pink', drone: true, gain: 0.18, filter: { type: 'bandpass', hz: 240, to: 520 }, tremolo: { hz: 0.15, depth: 0.5 } }, { wave: 'pink', scatter: 3.4, attack: 0.001, release: 0.04, gain: 0.2, filter: { type: 'highpass', hz: 2400 } }, { wave: 'pink', scatter: 0.6, attack: 0.002, release: 0.11, gain: 0.15, filter: { type: 'bandpass', hz: 900, to: 1800 } }, { wave: 'sine', notes: ['B6', 'C7'], scatter: 1.6, attack: 0.004, release: 0.05, gain: 0.03 }, { wave: 'sine', notes: ['E4', 'D4'], scatter: 0.02, glide: -1, attack: 0.05, release: 0.5, gain: 0.05 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'pink', attack: 0.004, release: 0.5, gain: 0.22, filter: { type: 'bandpass', hz: 500, to: 1700 } }, { wave: 'pink', attack: 0.001, release: 0.05, gain: 0.2, filter: { type: 'highpass', hz: 2600 } }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'A5'], step: 0.08, attack: 0.002, release: 0.5, gain: 0.14 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['D5', 'F#5', 'A5', 'D6'], step: 0.13, attack: 0.003, release: 1.6, gain: 0.12 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['E4', 'D4'], step: 0.3, glide: -1, attack: 0.04, release: 0.6, gain: 0.16 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.5, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="A pixel-art campsite at night: a campfire with sparks, a log seat, a glowing orange tent, a lantern, tall pines with an owl, a lake, mountains, a full moon, stars, and fireflies" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
