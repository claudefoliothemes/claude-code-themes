import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'roman-mosaic-live'

const { theme, problems } = makeColors({
  label: 'Roman Mosaic Live',
  only: 'dark',
  roles: { accent: '#e7a45a', danger: '#ff6b5e', success: '#73c9a0', warning: '#f2c766', pro: '#8fb4ee' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0f0c09',
        'surface-1': '#15110d',
        'surface-2': '#1c1712',
        'surface-3': '#251e18',
        'text-primary': '#f8f1e4',
        'text-secondary': '#dbd0bd',
        'text-muted': '#a89c88',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0b0907', opacity: 0.3 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.5, layers: [{ wave: 'pink', drone: true, gain: 0.15, filter: { type: 'lowpass', hz: 300, to: 620 }, tremolo: { hz: 0.11, depth: 0.6 } }, { wave: 'pink', drone: true, gain: 0.05, filter: { type: 'bandpass', hz: 1500, to: 2400 }, tremolo: { hz: 0.23, depth: 0.7 } }, { wave: 'triangle', notes: ['D4', 'F4', 'A4', 'C5', 'D5', 'E5'], scatter: 0.02, attack: 0.002, release: 1.4, gain: 0.06 }] }, cues: { click: { reverb: 0.45, layers: [{ wave: 'sine', notes: ['A5'], glide: -7, attack: 0.002, release: 0.22, gain: 0.2 }, { wave: 'pink', filter: { type: 'bandpass', hz: 900, to: 2200 }, attack: 0.02, release: 0.35, gain: 0.12 }] }, send: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['A4', 'D5'], step: 0.07, attack: 0.002, release: 0.4, gain: 0.13 }] }, done: { reverb: 0.55, layers: [{ wave: 'triangle', notes: ['D4', 'A4', 'D5', 'F5'], step: 0.11, attack: 0.002, release: 1.1, gain: 0.14 }] }, ask: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['D5', 'A5'], step: 0.17, attack: 0.002, release: 0.7, gain: 0.13 }] }, error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['D2'], glide: -4, attack: 0.006, release: 0.65, gain: 0.27 }] } } }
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
    const still = <Svg source={SCENE} alt="A Roman floor mosaic in cream, slate blue, terracotta, and ochre tiles: a leaping dolphin and fish at each side, a compass star in a round toothed border in the middle, braided borders at the top and bottom, and a row of curling waves" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
