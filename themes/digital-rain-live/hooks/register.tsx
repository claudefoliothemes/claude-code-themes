import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'digital-rain-live'

const { theme, problems } = makeColors({
  label: 'Digital Rain Live',
  only: 'dark',
  roles: { accent: '#39e58c', danger: '#ff5f6d', success: '#7be37b', warning: '#e6c84f', pro: '#9b8cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#030805',
        'surface-1': '#07100a',
        'surface-2': '#0a150d',
        'surface-3': '#0d1a10',
        'text-primary': '#dcffe4',
        'text-secondary': '#a9e6b6',
        'text-muted': '#78b886',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#030805', opacity: 0.5 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.2, layers: [{ wave: 'pink', drone: true, gain: 0.3, filter: { type: 'bandpass', hz: 140, to: 220 }, tremolo: { hz: 0.07, depth: 0.3 } }, { wave: 'pink', drone: true, gain: 0.07, filter: { type: 'bandpass', hz: 5200, to: 6800 }, tremolo: { hz: 0.21, depth: 0.5 } }, { wave: 'sine', notes: ['E6', 'G6', 'B6', 'D7'], scatter: 0.3, attack: 0.002, release: 0.05, gain: 0.07 }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['E4', 'G4', 'B4', 'D5', 'E5'], glide: -3, attack: 0.004, release: 0.35, gain: 0.3 }, { wave: 'pink', attack: 0.002, release: 0.12, gain: 0.14, filter: { type: 'highpass', hz: 3000 } }] }, send: { reverb: 0.15, layers: [{ wave: 'sine', notes: ['B5', 'E6'], step: 0.06, attack: 0.002, release: 0.07, gain: 0.26 }] }, done: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['E3', 'B3'], attack: 0.04, release: 1.2, gain: 0.18 }, { wave: 'sine', notes: ['E6'], attack: 0.003, release: 0.3, gain: 0.07 }] }, ask: { reverb: 0.2, layers: [{ wave: 'sine', notes: ['G5', 'B5', 'E6'], step: 0.09, attack: 0.003, release: 0.1, gain: 0.26 }] }, error: { reverb: 0.2, layers: [{ wave: 'sine', notes: ['E3'], glide: -7, attack: 0.006, release: 0.4, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="Columns of bright green code glyphs falling down a black screen in two layers, with white heads and fading tails" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
