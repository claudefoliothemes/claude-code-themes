import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'koi-pond-live'

const { theme, problems } = makeColors({
  label: 'Koi Pond Live',
  only: 'dark',
  roles: { accent: '#ff8a4a', danger: '#ff6b6b', success: '#5fd98f', warning: '#ffd166', pro: '#8fd3e8' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#061412',
        'surface-1': '#0a1b19',
        'surface-2': '#0f2320',
        'surface-3': '#142b27',
        'text-primary': '#f0f6ee',
        'text-secondary': '#cadacf',
        'text-muted': '#8ea89c',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#04100f', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.7, layers: [{ wave: 'pink', drone: true, gain: 0.12, filter: { type: 'bandpass', hz: 240, to: 620 }, tremolo: { hz: 0.06, depth: 0.5 } }, { wave: 'sine', notes: ['D5', 'E5', 'G5', 'A5', 'B5', 'D6'], scatter: 0.022, attack: 0.004, release: 3.2, gain: 0.07 }, { wave: 'sine', notes: ['G2', 'A2'], scatter: 0.006, glide: -7, attack: 0.004, release: 0.35, gain: 0.1 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['G5', 'B5'], glide: -2, attack: 0.003, release: 0.5, gain: 0.16 }, { wave: 'pink', attack: 0.004, release: 0.2, gain: 0.08, filter: { type: 'bandpass', hz: 1100 } }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'G5', 'B5'], step: 0.08, attack: 0.004, release: 0.6, gain: 0.15 }] }, done: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['D5', 'G5', 'B5'], step: 0.14, attack: 0.008, release: 1.8, gain: 0.14 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['G5', 'B5'], step: 0.2, attack: 0.004, release: 0.9, gain: 0.16 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="Six koi in white, red, gold, black, and orange swimming in dark green water seen from above, with lily pads and pink lotus flowers around the edges" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
