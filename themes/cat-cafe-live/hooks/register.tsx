import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'cat-cafe-live'

const { theme, problems } = makeColors({
  label: 'Cat Café Live',
  only: 'dark',
  roles: { accent: '#cba6f7', danger: '#f38ba8', success: '#a6e3a1', warning: '#f9e2af', pro: '#b4befe' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1c1927',
        'surface-1': '#221f30',
        'surface-2': '#282538',
        'surface-3': '#2e2b40',
        'text-primary': '#e9e2f5',
        'text-secondary': '#cbc2dc',
        'text-muted': '#a39ab8',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#1b1826', opacity: 0.45 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.4, layers: [{ wave: 'pink', drone: true, gain: 0.3, filter: { type: 'bandpass', hz: 70, to: 130 }, tremolo: { hz: 0.35, depth: 0.7 } }, { wave: 'pink', drone: true, gain: 0.05, filter: { type: 'bandpass', hz: 900, to: 1500 }, tremolo: { hz: 0.08, depth: 0.5 } }, { wave: 'sine', notes: ['C5', 'E5', 'G5', 'A5', 'C6', 'E6'], scatter: 0.05, attack: 0.003, release: 1.3, gain: 0.09 }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['E5', 'G5', 'A5'], glide: 4, attack: 0.03, release: 0.35, gain: 0.22 }] }, send: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['G5', 'C6'], step: 0.08, attack: 0.003, release: 0.4, gain: 0.18 }] }, done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.11, attack: 0.004, release: 1.4, gain: 0.15 }] }, ask: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A5', 'E6'], glide: 3, step: 0.16, attack: 0.02, release: 0.5, gain: 0.18 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['C4'], glide: -5, attack: 0.01, release: 0.5, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="A cozy cat cafe at night with an arched window showing a crescent moon, a grey cat on the windowsill beside a plant and a steaming mug, a calico cat on a shelf under a lamp, an orange tabby asleep on a purple rug, and a shelf of colored cups" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
