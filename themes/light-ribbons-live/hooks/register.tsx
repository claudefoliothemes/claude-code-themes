import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'light-ribbons-live'

const { theme, problems } = makeColors({
  label: 'Light Ribbons Live',
  only: 'dark',
  roles: { accent: '#5cd0ff', danger: '#ff6b7f', success: '#84e07a', warning: '#ffc65c', pro: '#b09cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#09090f',
        'surface-1': '#0e0e15',
        'surface-2': '#14141c',
        'surface-3': '#1a1a24',
        'text-primary': '#f3f4f7',
        'text-secondary': '#cfd1d9',
        'text-muted': '#9497a4',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#040409', opacity: 0.48 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.8, layers: [{ wave: 'sine', drone: true, notes: ['A1'], gain: 0.045, tremolo: { hz: 0.15, depth: 0.3 } }, { wave: 'sine', notes: ['E4', 'A4', 'B4', 'C#5', 'E5', 'F#5'], scatter: 0.014, attack: 0.08, release: 3, glide: 2, gain: 0.05 }] }, cues: { click: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A5', 'C#6'], attack: 0.002, release: 0.35, gain: 0.15 }, { wave: 'pink', attack: 0.001, release: 0.05, gain: 0.12, filter: { type: 'bandpass', hz: 2200 } }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E5', 'A5', 'C#6'], step: 0.07, attack: 0.003, release: 0.5, gain: 0.15 }] }, done: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['E5', 'C#6', 'A5', 'C#6'], step: 0.11, attack: 0.005, release: 1.5, gain: 0.14 }] }, ask: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['A5', 'C#6'], step: 0.18, attack: 0.003, release: 0.8, gain: 0.15 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="Fans of thin glowing lines in blue, amber, and green sweeping across a black background, each trailing behind a brighter four-cornered shape" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
