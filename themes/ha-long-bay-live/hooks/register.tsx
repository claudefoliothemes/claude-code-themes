import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'ha-long-bay-live'

const { theme, problems } = makeColors({
  label: 'Ha Long Bay Live',
  only: 'dark',
  roles: { accent: '#ff9466', danger: '#ff6b7d', success: '#62d6b4', warning: '#ffd27a', pro: '#b9a4ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#060c12',
        'surface-1': '#0a121a',
        'surface-2': '#0f1922',
        'surface-3': '#16222c',
        'text-primary': '#f4f1ea',
        'text-secondary': '#cfd6d8',
        'text-muted': '#93a3a8',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#04090e', opacity: 0.36 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.75, layers: [{ wave: 'pink', drone: true, gain: 0.15, filter: { type: 'bandpass', hz: 300, to: 700 }, tremolo: { hz: 0.11, depth: 0.6 } }, { wave: 'sine', notes: ['D5', 'E5', 'G5', 'A5', 'B5', 'D6'], scatter: 0.022, attack: 0.09, release: 2.6, glide: 2, gain: 0.045 }, { wave: 'triangle', notes: ['D4', 'G4', 'A4', 'B4', 'D5'], scatter: 0.03, attack: 0.003, release: 1.1, gain: 0.035 }] }, cues: { click: { reverb: 0.6, layers: [{ wave: 'triangle', notes: ['A4', 'D5'], step: 0.05, attack: 0.003, release: 0.7, gain: 0.15 }] }, send: { reverb: 0.6, layers: [{ wave: 'triangle', notes: ['D5', 'G5'], step: 0.08, attack: 0.003, release: 0.6, gain: 0.13 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['D4', 'G4', 'A4', 'D5'], step: 0.14, attack: 0.02, release: 2, gain: 0.12 }] }, ask: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['B4', 'E5'], step: 0.2, attack: 0.02, release: 1, gain: 0.14 }] }, error: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D3'], glide: -4, attack: 0.01, release: 0.7, gain: 0.25 }] } } }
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
    const still = <Svg source={SCENE} alt="Ha Long Bay at dusk: tall limestone islands in calm jade water fading into mist under a peach and teal sky, a wooden junk with three ribbed red sails and lit lanterns at the left, and at the right a floating village at the foot of an island, a rower in a conical hat in a round basket boat, and a pink lotus lantern afloat" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
