import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'watch-movement-live'

const { theme, problems } = makeColors({
  label: 'Watch Movement Live',
  only: 'dark',
  roles: { accent: '#e8bd62', danger: '#ff5f78', success: '#78d3a8', warning: '#f3c66a', pro: '#7f9dff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b0b0d',
        'surface-1': '#101013',
        'surface-2': '#16161a',
        'surface-3': '#1e1e23',
        'text-primary': '#f5f2ea',
        'text-secondary': '#d2cec4',
        'text-muted': '#9c988e',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#08080a', opacity: 0.3 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.2, layers: [{ wave: 'pink', scatter: 4, attack: 0.001, release: 0.018, gain: 0.1, filter: { type: 'bandpass', hz: 4200, to: 3000 } }, { wave: 'pink', scatter: 2, attack: 0.001, release: 0.03, gain: 0.05, filter: { type: 'bandpass', hz: 2100, to: 1600 } }, { wave: 'pink', drone: true, gain: 0.03, filter: { type: 'lowpass', hz: 200, to: 300 }, tremolo: { hz: 0.05, depth: 0.5 } }] }, cues: { click: { reverb: 0.2, layers: [{ wave: 'pink', filter: { type: 'bandpass', hz: 3400, to: 1800 }, attack: 0.001, release: 0.04, gain: 0.3 }, { wave: 'triangle', notes: ['E6'], attack: 0.001, release: 0.25, gain: 0.06 }] }, send: { reverb: 0.25, layers: [{ wave: 'triangle', notes: ['B5', 'E6'], step: 0.06, attack: 0.001, release: 0.18, gain: 0.1 }] }, done: { reverb: 0.45, layers: [{ wave: 'sine', notes: ['E5', 'G#5', 'B5', 'E6'], step: 0.12, attack: 0.002, release: 1.2, gain: 0.13 }] }, ask: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['B5', 'E6'], step: 0.18, attack: 0.002, release: 0.8, gain: 0.13 }] }, error: { reverb: 0.2, layers: [{ wave: 'triangle', notes: ['E3'], glide: -5, attack: 0.004, release: 0.5, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="The movement of a mechanical watch: brass and steel gears, polished bridges with ruby bearings, blue screws, and a gold balance wheel with a blue spiral spring on a dark finished plate" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
