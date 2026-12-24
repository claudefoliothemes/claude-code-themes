import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'botanical-night-live'

const { theme, problems } = makeColors({
  label: 'Botanical Night Live',
  only: 'dark',
  roles: { accent: '#8fd19a', danger: '#f0708a', success: '#7ed3a0', warning: '#e0b876', pro: '#a7b8f0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b0d0c',
        'surface-1': '#101311',
        'surface-2': '#161a17',
        'surface-3': '#1d221e',
        'text-primary': '#f3f1e6',
        'text-secondary': '#cfd1c1',
        'text-muted': '#999d8c',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#080a09', opacity: 0.3 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.6, layers: [{ wave: 'pink', drone: true, gain: 0.08, filter: { type: 'bandpass', hz: 3800, to: 4600 }, tremolo: { hz: 3.1, depth: 0.9 } }, { wave: 'pink', drone: true, gain: 0.12, filter: { type: 'lowpass', hz: 220, to: 380 }, tremolo: { hz: 0.07, depth: 0.6 } }, { wave: 'triangle', notes: ['E3', 'B3', 'G4', 'A4', 'D5'], scatter: 0.024, attack: 0.005, release: 1.8, gain: 0.05 }] }, cues: { click: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['G5'], attack: 0.002, release: 0.4, gain: 0.12 }, { wave: 'pink', filter: { type: 'bandpass', hz: 2600, to: 1400 }, attack: 0.004, release: 0.12, gain: 0.1 }] }, send: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['D5', 'G5'], step: 0.07, attack: 0.002, release: 0.35, gain: 0.12 }] }, done: { reverb: 0.6, layers: [{ wave: 'triangle', notes: ['E4', 'G4', 'B4', 'D5'], step: 0.11, attack: 0.003, release: 1, gain: 0.14 }] }, ask: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['B4', 'E5'], step: 0.17, attack: 0.003, release: 0.6, gain: 0.14 }] }, error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['E2'], glide: -5, attack: 0.006, release: 0.7, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="An engraving on black of tall green, blue-gray, and copper ferns with curled fiddleheads, a pale moon ringed with rays, and a large green moth with rose eyespots, inside a thin gold border" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
