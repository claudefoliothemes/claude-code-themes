import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'nyc-live'

const { theme, problems } = makeColors({
  label: 'NYC Live',
  only: 'dark',
  roles: { accent: '#ffb060', danger: '#ff5a5a', success: '#7ad8b0', warning: '#ffd166', pro: '#7ab0ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#120f22',
        'surface-1': '#17132b',
        'surface-2': '#1c1734',
        'surface-3': '#211b3d',
        'text-primary': '#f4eef6',
        'text-secondary': '#d5cadc',
        'text-muted': '#a093b0',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#100d1e', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.5, layers: [{ wave: 'pink', drone: true, gain: 0.3, filter: { type: 'bandpass', hz: 110, to: 250 }, tremolo: { hz: 0.05, depth: 0.35 } }, { wave: 'pink', drone: true, gain: 0.06, filter: { type: 'bandpass', hz: 1600, to: 2600 }, tremolo: { hz: 0.18, depth: 0.6 } }, { wave: 'sine', notes: ['D4', 'F4', 'A4', 'C5', 'E5', 'G5'], scatter: 0.05, attack: 0.01, release: 1.2, gain: 0.1, filter: { type: 'lowpass', hz: 1800 } }, { wave: 'sine', notes: ['D3', 'A3'], scatter: 0.02, attack: 0.25, release: 2.4, gain: 0.1 }] }, cues: { click: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A4', 'C5', 'E5', 'G5'], attack: 0.005, release: 0.5, gain: 0.2 }, { wave: 'sine', notes: ['D4', 'F4', 'A4', 'C5'], attack: 0.006, release: 0.4, gain: 0.1 }] }, send: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['A4', 'D5', 'E5'], step: 0.07, attack: 0.004, release: 0.3, gain: 0.2 }] }, done: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['D4', 'A4', 'C5', 'E5'], step: 0.12, attack: 0.006, release: 1.4, gain: 0.16 }] }, ask: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['G5', 'E5', 'G5'], step: 0.15, attack: 0.004, release: 0.7, gain: 0.17 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="The New York skyline at dusk across dark water: a tall glass tower with a spire, a stepped stone tower with a lit top, a tower with a white arched crown, the Statue of Liberty at the left, rows of buildings with lit windows, a crescent moon, and a stone suspension bridge with arched towers, all reflected in the water" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
