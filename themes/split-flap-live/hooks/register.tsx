import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'split-flap-live'

const { theme, problems } = makeColors({
  label: 'Split-Flap Live',
  only: 'dark',
  roles: { accent: '#ffb833', danger: '#ff5f56', success: '#73eb80', warning: '#ffd166', pro: '#8fb8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#08090c',
        'surface-1': '#0c0e12',
        'surface-2': '#111318',
        'surface-3': '#16191f',
        'text-primary': '#f2eedd',
        'text-secondary': '#d0ccbc',
        'text-muted': '#989588',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#06070a', opacity: 0.64 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.8, layers: [{ wave: 'pink', drone: true, gain: 0.14, filter: { type: 'bandpass', hz: 180, to: 520 }, tremolo: { hz: 0.05, depth: 0.4 } }, { wave: 'pink', attack: 0.001, release: 0.03, gain: 0.07, scatter: 0.6, filter: { type: 'bandpass', hz: 3200 } }, { wave: 'sine', notes: ['G4', 'C5', 'E5'], scatter: 0.008, attack: 0.01, release: 2.5, gain: 0.04 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'pink', attack: 0.001, release: 0.05, gain: 0.22, filter: { type: 'bandpass', hz: 2800 } }, { wave: 'pink', attack: 0.03, release: 0.06, gain: 0.14, filter: { type: 'bandpass', hz: 3600 } }] }, send: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['G4', 'C5', 'E5'], step: 0.16, attack: 0.01, release: 0.9, gain: 0.15 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.18, attack: 0.01, release: 1.8, gain: 0.14 }] }, ask: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['E5', 'C5'], step: 0.25, attack: 0.01, release: 1, gain: 0.16 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['C3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="A dark split-flap departure board titled DEPARTURES with rows such as DEEP WORK, FIRST DRAFT, and SMALL WINS, each with a time, a gate, and a status like ON TIME, BOARDING in amber, or LANDED in green" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
