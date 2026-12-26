import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'black-hole-live'

const { theme, problems } = makeColors({
  label: 'Black Hole Live',
  only: 'dark',
  roles: { accent: '#ffb45c', danger: '#ff6b6b', success: '#66e39a', warning: '#ffd166', pro: '#bd8cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#05060c',
        'surface-1': '#0a0c14',
        'surface-2': '#10131d',
        'surface-3': '#181c28',
        'text-primary': '#f3f5fa',
        'text-secondary': '#cdd3e0',
        'text-muted': '#96a0b4',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#020308', opacity: 0.28 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.5, layers: [{ wave: 'pink', drone: true, gain: 0.13, filter: { type: 'bandpass', hz: 60, to: 115 }, tremolo: { hz: 0.12, depth: 0.5 } }, { wave: 'pink', drone: true, gain: 0.022, filter: { type: 'bandpass', hz: 2400, to: 4200 }, tremolo: { hz: 0.05, depth: 0.7 } }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['D2'], glide: -8, attack: 0.01, release: 0.9, gain: 0.24 }, { wave: 'pink', filter: { type: 'bandpass', hz: 1600, to: 200 }, attack: 0.02, release: 0.8, gain: 0.14 }] }, send: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['D4', 'A4'], step: 0.07, attack: 0.003, release: 0.25, gain: 0.12 }] }, done: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['D3', 'A3', 'D4', 'F#4'], step: 0.11, attack: 0.004, release: 1, gain: 0.14 }] }, ask: { reverb: 0.45, layers: [{ wave: 'triangle', notes: ['A3', 'E4'], step: 0.17, attack: 0.004, release: 0.6, gain: 0.13 }] }, error: { reverb: 0.35, layers: [{ wave: 'triangle', notes: ['D2'], glide: -5, attack: 0.005, release: 0.7, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="A black hole with a glowing gold disk on the right of a dark starry sky, and spiral lines of small colored code winding into it from the left" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
