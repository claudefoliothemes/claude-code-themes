import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'retro-room-live'

const { theme, problems } = makeColors({
  label: 'Retro Room Live',
  only: 'dark',
  roles: { accent: '#5fd6d0', danger: '#ff5f7a', success: '#7be08a', warning: '#ffd166', pro: '#b48cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1b1422',
        'surface-1': '#21192a',
        'surface-2': '#271e32',
        'surface-3': '#2d233a',
        'text-primary': '#f4ecf2',
        'text-secondary': '#d6c8d6',
        'text-muted': '#a596aa',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#1a1320', opacity: 0.45 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.25, layers: [{ wave: 'pink', drone: true, gain: 0.1, filter: { type: 'bandpass', hz: 4200, to: 6000 }, tremolo: { hz: 0.1, depth: 0.2 } }, { wave: 'pink', drone: true, gain: 0.22, filter: { type: 'bandpass', hz: 110, to: 130 }, tremolo: { hz: 0.08, depth: 0.2 } }, { wave: 'sine', notes: ['C4', 'E4', 'G4', 'A4', 'C5', 'D5', 'G5'], scatter: 0.1, attack: 0.003, release: 0.18, gain: 0.08 }, { wave: 'sine', notes: ['C3', 'G3'], scatter: 0.02, attack: 0.2, release: 2, gain: 0.08 }] }, cues: { click: { reverb: 0.15, layers: [{ wave: 'sine', notes: ['C5', 'G5'], attack: 0.002, release: 0.09, gain: 0.26 }] }, send: { reverb: 0.15, layers: [{ wave: 'sine', notes: ['G4', 'C5', 'G5'], step: 0.05, attack: 0.002, release: 0.08, gain: 0.24 }] }, done: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.08, attack: 0.002, release: 0.22, gain: 0.2 }] }, ask: { reverb: 0.2, layers: [{ wave: 'sine', notes: ['E5', 'G5', 'E5'], step: 0.09, attack: 0.002, release: 0.12, gain: 0.22 }] }, error: { reverb: 0.15, layers: [{ wave: 'sine', notes: ['C4', 'C3'], step: 0.12, glide: -4, attack: 0.004, release: 0.3, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="A cozy 1990s bedroom at night with a wall covered in colorful posters, fairy lights, a CRT television on a wooden dresser showing a platform game, a gray game console on a round rug, a bed with a red plaid cover, a window with blinds and teal curtains, and a desk with a beige computer, a pink lava lamp, and a glowing table lamp" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
