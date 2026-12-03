import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'blob-lamp'

const { theme, problems } = makeColors({
  label: 'Blob Lamp',
  only: 'dark',
  roles: { accent: '#ff9a42', danger: '#ff5a6a', success: '#7ae0a8', warning: '#ffd070', pro: '#ff6ab8' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#140822',
        'surface-1': '#1a0c2a',
        'surface-2': '#201032',
        'surface-3': '#26143a',
        'text-primary': '#fdf2f8',
        'text-secondary': '#e6d0e2',
        'text-muted': '#b09ab4',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#12061f', opacity: 0.5 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.25, layers: [{ wave: 'pink', drone: true, gain: 0.34, filter: { type: 'bandpass', hz: 110, to: 170 }, tremolo: { hz: 0.1, depth: 0.3 } }, { wave: 'sine', notes: ['E3', 'G3', 'A3', 'C4'], scatter: 0.07, glide: 7, attack: 0.02, release: 0.26, gain: 0.26, filter: { type: 'lowpass', hz: 800 } }, { wave: 'sine', notes: ['C3', 'D3'], scatter: 0.025, glide: -5, attack: 0.03, release: 0.4, gain: 0.2, filter: { type: 'lowpass', hz: 500 } }] }, cues: { click: { reverb: 0.18, layers: [{ wave: 'sine', notes: ['C4', 'D4', 'E4', 'G4', 'A4'], glide: 8, attack: 0.01, release: 0.16, gain: 0.36 }, { wave: 'sine', notes: ['C3', 'D3', 'E3', 'G3', 'A3'], glide: -4, attack: 0.012, release: 0.22, gain: 0.2 }] }, send: { reverb: 0.2, layers: [{ wave: 'sine', notes: ['G3', 'C4'], step: 0.1, glide: 6, attack: 0.012, release: 0.16, gain: 0.34 }] }, done: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['C3', 'G3'], attack: 0.05, release: 1.2, gain: 0.2, filter: { type: 'lowpass', hz: 1000 } }, { wave: 'sine', notes: ['E4'], glide: 4, attack: 0.01, release: 0.3, gain: 0.12 }] }, ask: { reverb: 0.2, layers: [{ wave: 'sine', notes: ['E4', 'A4'], step: 0.14, glide: 8, attack: 0.01, release: 0.14, gain: 0.34 }] }, error: { reverb: 0.25, layers: [{ wave: 'sine', notes: ['G2'], glide: -8, attack: 0.01, release: 0.45, gain: 0.32 }] } } }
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
    const still = <Svg source={SCENE} alt="Glowing orange wax blobs floating in dark violet liquid, with yellow wax pooled along the bottom and a rim of wax along the top" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
