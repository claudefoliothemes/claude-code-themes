import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'night-race-live'

const { theme, problems } = makeColors({
  label: 'Night Race Live',
  only: 'dark',
  roles: { accent: '#ff5a40', danger: '#ff6b6b', success: '#58d68d', warning: '#ffc24a', pro: '#8fa8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#060a08',
        'surface-1': '#0b100d',
        'surface-2': '#111713',
        'surface-3': '#19201b',
        'text-primary': '#f4f6f3',
        'text-secondary': '#cfd6d0',
        'text-muted': '#97a39a',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#020604', opacity: 0.28 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.35, layers: [{ wave: 'pink', drone: true, gain: 0.12, filter: { type: 'bandpass', hz: 90, to: 170 }, tremolo: { hz: 0.35, depth: 0.35 } }, { wave: 'pink', scatter: 0.14, attack: 0.3, release: 1.1, gain: 0.07, filter: { type: 'bandpass', hz: 700, to: 230 } }, { wave: 'pink', drone: true, gain: 0.03, filter: { type: 'bandpass', hz: 1500, to: 2400 }, tremolo: { hz: 0.08, depth: 0.6 } }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['A2'], glide: 9, attack: 0.02, release: 0.5, gain: 0.2 }, { wave: 'pink', filter: { type: 'bandpass', hz: 300, to: 1400 }, attack: 0.03, release: 0.5, gain: 0.16 }] }, send: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['E4', 'A4'], step: 0.07, attack: 0.003, release: 0.22, gain: 0.12 }] }, done: { reverb: 0.45, layers: [{ wave: 'triangle', notes: ['A3', 'E4', 'A4', 'C#5'], step: 0.1, attack: 0.004, release: 0.9, gain: 0.14 }] }, ask: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['E4', 'B4'], step: 0.17, attack: 0.004, release: 0.6, gain: 0.13 }] }, error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['A2'], glide: -6, attack: 0.005, release: 0.7, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="An aerial night view of a winding race track outlined by glowing red and white light trails, with red and white kerbs, gravel traps, a starting grid, a grandstand of small lights, and floodlights on dark green grass" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
