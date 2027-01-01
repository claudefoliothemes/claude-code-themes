import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'pixel-lighthouse-live'

const { theme, problems } = makeColors({
  label: 'Pixel Lighthouse Live',
  only: 'dark',
  roles: { accent: '#ffc861', danger: '#ff6b7a', success: '#6fd6a8', warning: '#ff9e64', pro: '#a9b8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#070b18',
        'surface-1': '#0c1222',
        'surface-2': '#11192c',
        'surface-3': '#182238',
        'text-primary': '#f3f1e6',
        'text-secondary': '#cdd3e0',
        'text-muted': '#929db5',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#050916', opacity: 0.36 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.65, layers: [{ wave: 'pink', drone: true, gain: 0.2, filter: { type: 'lowpass', hz: 240, to: 560 }, tremolo: { hz: 0.08, depth: 0.75 } }, { wave: 'pink', drone: true, gain: 0.07, filter: { type: 'bandpass', hz: 1100, to: 1800 }, tremolo: { hz: 0.08, depth: 0.9 } }, { wave: 'sine', notes: ['A5', 'E6'], scatter: 0.014, attack: 0.002, release: 2.6, gain: 0.028 }] }, cues: { click: { reverb: 0.8, layers: [{ wave: 'triangle', notes: ['A2'], attack: 0.25, release: 2.6, gain: 0.16 }, { wave: 'sine', notes: ['E3'], attack: 0.3, release: 2.2, gain: 0.07 }] }, send: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['A4', 'E5'], step: 0.08, attack: 0.004, release: 0.7, gain: 0.12 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['A4', 'C#5', 'E5', 'A5'], step: 0.16, attack: 0.004, release: 2, gain: 0.11 }] }, ask: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['E5', 'A5'], step: 0.2, attack: 0.004, release: 1.2, gain: 0.13 }] }, error: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['A2'], glide: -4, attack: 0.02, release: 0.8, gain: 0.24 }] } } }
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
    const still = <Svg source={SCENE} alt="A pixel-art lighthouse at night: a red and white striped tower with a lit lamp and a beam over the sea, a keeper's cottage with glowing windows and a smoking chimney, a ginger cat on a wall, stone steps down a cliff to a jetty, a small fishing boat with a lantern, a seal on a rock, a full moon, stars, and drifting clouds" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
