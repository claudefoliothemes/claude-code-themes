import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'lantern-river'

const { theme, problems } = makeColors({
  label: 'Lantern River',
  only: 'dark',
  roles: { accent: '#ffb45e', danger: '#ff6b6b', success: '#8fd6a0', warning: '#ffd27a', pro: '#b9a4ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#080a1a',
        'surface-1': '#0c0f22',
        'surface-2': '#10132a',
        'surface-3': '#141732',
        'text-primary': '#f6f0e4',
        'text-secondary': '#d3cde0',
        'text-muted': '#9a96b4',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#060814', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.5, layers: [{ wave: 'pink', drone: true, gain: 0.34, filter: { type: 'bandpass', hz: 380, to: 820 }, tremolo: { hz: 0.08, depth: 0.5 } }, { wave: 'pink', drone: true, gain: 0.06, filter: { type: 'bandpass', hz: 2200, to: 3200 }, tremolo: { hz: 0.23, depth: 0.6 } }, { wave: 'sine', notes: ['D4', 'E4', 'G4', 'A4', 'B4', 'D5', 'E5'], scatter: 0.05, attack: 0.003, release: 1.3, gain: 0.11 }] }, cues: { click: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D5', 'E5', 'G5', 'A5', 'B5'], glide: -1, attack: 0.003, release: 0.6, gain: 0.22 }, { wave: 'pink', attack: 0.004, release: 0.14, gain: 0.12, filter: { type: 'bandpass', hz: 1200 } }] }, send: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A4', 'D5', 'E5'], step: 0.08, attack: 0.003, release: 0.5, gain: 0.18 }] }, done: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['D4', 'A4', 'D5', 'E5'], step: 0.13, attack: 0.004, release: 1.5, gain: 0.16 }] }, ask: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['B4', 'E5'], step: 0.2, attack: 0.003, release: 0.9, gain: 0.18 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="Glowing paper lanterns floating on a dark river at night with long reflections, a full moon over black hills, and a red torii gate standing in the water" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
