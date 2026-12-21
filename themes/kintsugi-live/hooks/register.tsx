import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'kintsugi-live'

const { theme, problems } = makeColors({
  label: 'Kintsugi Live',
  only: 'dark',
  roles: { accent: '#e2b04e', danger: '#ff6f6a', success: '#7fcfa6', warning: '#f0b45c', pro: '#8fa8e8' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a0c13',
        'surface-1': '#0f121b',
        'surface-2': '#141823',
        'surface-3': '#1a1f2c',
        'text-primary': '#f4eee0',
        'text-secondary': '#d3cbb9',
        'text-muted': '#9f988a',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#080a10', opacity: 0.34 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.85, layers: [{ wave: 'pink', drone: true, gain: 0.16, filter: { type: 'bandpass', hz: 100, to: 210 }, tremolo: { hz: 0.04, depth: 0.4 } }, { wave: 'sine', notes: ['D3', 'A3'], scatter: 0.018, attack: 0.02, release: 4, gain: 0.09 }, { wave: 'sine', notes: ['D5', 'E5', 'A5', 'B5'], scatter: 0.022, attack: 0.006, release: 3, gain: 0.04 }] }, cues: { click: { reverb: 0.85, layers: [{ wave: 'sine', notes: ['A5', 'E6'], step: 0.03, attack: 0.002, release: 1.6, gain: 0.13 }, { wave: 'sine', notes: ['D4'], attack: 0.004, release: 2, gain: 0.1 }] }, send: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['A5'], attack: 0.003, release: 0.6, gain: 0.14 }] }, done: { reverb: 0.85, layers: [{ wave: 'sine', notes: ['D4', 'A4', 'E5', 'A5'], step: 0.16, attack: 0.004, release: 2.4, gain: 0.13 }] }, ask: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['E5', 'B5'], step: 0.22, attack: 0.004, release: 1.2, gain: 0.14 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -4, attack: 0.004, release: 0.7, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="Black glazed ceramic covered in branching cracks filled with shining gold that spread from one point at the right, with some pieces in patterned indigo, green, and gray" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
