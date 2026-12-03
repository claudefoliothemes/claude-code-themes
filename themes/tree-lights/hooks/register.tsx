import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'tree-lights'

const { theme, problems } = makeColors({
  label: 'Tree Lights',
  only: 'dark',
  roles: { accent: '#f2c14e', danger: '#ff6b6b', success: '#4fd18b', warning: '#ffb347', pro: '#7fb4ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a1122',
        'surface-1': '#0e172b',
        'surface-2': '#121d34',
        'surface-3': '#16233d',
        'text-primary': '#f3f6ff',
        'text-secondary': '#cdd7ec',
        'text-muted': '#95a3c0',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#070d1c', opacity: 0.45 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.5, layers: [{ wave: 'pink', drone: true, gain: 0.3, filter: { type: 'bandpass', hz: 240, to: 520 }, tremolo: { hz: 0.05, depth: 0.5 } }, { wave: 'sine', notes: ['C5', 'E5', 'G5', 'A5', 'C6', 'E6'], scatter: 0.05, attack: 0.003, release: 1.4, gain: 0.1 }, { wave: 'sine', notes: ['C4', 'G4'], scatter: 0.02, attack: 0.3, release: 2.4, gain: 0.08 }] }, cues: { click: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['C6', 'E6', 'G6', 'A6'], attack: 0.002, release: 0.6, gain: 0.2 }, { wave: 'sine', notes: ['C5', 'E5', 'G5', 'A5'], attack: 0.004, release: 0.5, gain: 0.1 }] }, send: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['G5', 'C6', 'E6'], step: 0.07, attack: 0.003, release: 0.4, gain: 0.18 }] }, done: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.11, attack: 0.004, release: 1.5, gain: 0.15 }] }, ask: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E6', 'C6', 'E6'], step: 0.14, attack: 0.003, release: 0.6, gain: 0.17 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['C3'], glide: -4, attack: 0.01, release: 0.6, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="A tall dark green Christmas tree covered in small coloured lights with a glowing star on top, on snowy ground at night with snow falling" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
