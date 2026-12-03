import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'zen-garden'

const { theme, problems } = makeColors({
  label: 'Zen Garden',
  only: 'dark',
  roles: { accent: '#9cb4e8', danger: '#ff7a7a', success: '#8ad8a8', warning: '#ffcf8a', pro: '#f4bccb' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0f1424',
        'surface-1': '#141a2c',
        'surface-2': '#192034',
        'surface-3': '#1e263c',
        'text-primary': '#f2f5fc',
        'text-secondary': '#cfd6e8',
        'text-muted': '#98a2bc',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0e1322', opacity: 0.45 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.35, layers: [{ wave: 'pink', drone: true, gain: 0.5, filter: { type: 'bandpass', hz: 300, to: 520 }, tremolo: { hz: 0.08, depth: 0.4 } }, { wave: 'sine', notes: ['D3', 'A3'], scatter: 0.03, glide: -2, attack: 0.004, release: 0.25, gain: 0.3, filter: { type: 'lowpass', hz: 700 } }, { wave: 'sine', notes: ['A5', 'D6', 'E6'], scatter: 0.05, glide: 4, attack: 0.003, release: 0.12, gain: 0.16 }] }, cues: { click: { reverb: 0.2, layers: [{ wave: 'pink', attack: 0.01, release: 0.18, gain: 0.28, filter: { type: 'highpass', hz: 1800 } }, { wave: 'sine', notes: ['D4', 'E4', 'G4', 'A4', 'B4'], glide: -2, attack: 0.004, release: 0.14, gain: 0.2 }] }, send: { reverb: 0.2, layers: [{ wave: 'sine', notes: ['A3', 'D4'], step: 0.09, glide: -2, attack: 0.004, release: 0.12, gain: 0.34, filter: { type: 'lowpass', hz: 900 } }] }, done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D3', 'A3'], attack: 0.03, release: 1.6, gain: 0.2 }, { wave: 'sine', notes: ['A5'], attack: 0.004, release: 0.6, gain: 0.08 }] }, ask: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['E5', 'A5'], step: 0.16, attack: 0.004, release: 0.35, gain: 0.26 }] }, error: { reverb: 0.25, layers: [{ wave: 'sine', notes: ['A2'], glide: -6, attack: 0.008, release: 0.5, gain: 0.32 }] } } }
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
    const still = <Svg source={SCENE} alt="A Japanese dry garden seen from above at night: blue-gray sand raked in straight lines with rings around dark stones, a warm glow at the left, and pink petals" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
