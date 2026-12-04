import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'tokyo-live'

const { theme, problems } = makeColors({
  label: 'Tokyo Live',
  only: 'dark',
  roles: { accent: '#ff8a4c', danger: '#ff5a6e', success: '#7fe0b0', warning: '#ffcf6b', pro: '#7fb8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#140b20',
        'surface-1': '#1a1029',
        'surface-2': '#201432',
        'surface-3': '#26183b',
        'text-primary': '#f6ecf4',
        'text-secondary': '#d8c6dc',
        'text-muted': '#a592b0',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#120a1c', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.5, layers: [{ wave: 'pink', drone: true, gain: 0.3, filter: { type: 'bandpass', hz: 110, to: 240 }, tremolo: { hz: 0.06, depth: 0.35 } }, { wave: 'pink', drone: true, gain: 0.06, filter: { type: 'bandpass', hz: 1800, to: 2800 }, tremolo: { hz: 0.19, depth: 0.6 } }, { wave: 'sine', notes: ['A4', 'C5', 'D5', 'E5', 'G5', 'A5'], scatter: 0.05, attack: 0.004, release: 1.1, gain: 0.1 }, { wave: 'sine', notes: ['A2', 'E3'], scatter: 0.02, attack: 0.3, release: 2.4, gain: 0.1 }] }, cues: { click: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A5', 'C6', 'D6', 'E6'], glide: -1, attack: 0.003, release: 0.5, gain: 0.22 }, { wave: 'sine', notes: ['A4', 'C5', 'D5', 'E5'], attack: 0.004, release: 0.4, gain: 0.1 }] }, send: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['E5', 'A5', 'C6'], step: 0.07, attack: 0.003, release: 0.3, gain: 0.2 }] }, done: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['A4', 'E5', 'A5', 'C6'], step: 0.12, attack: 0.004, release: 1.4, gain: 0.16 }] }, ask: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'G5'], step: 0.18, attack: 0.003, release: 0.8, gain: 0.18 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['A2'], glide: -5, attack: 0.01, release: 0.6, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="The Tokyo skyline at dusk across a dark bay: an orange lattice tower, a tall slim blue tower with two decks, a snowcapped mountain against a magenta and orange sky, rows of buildings with lit windows and red roof lamps, and a white suspension bridge, all reflected in the water" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
