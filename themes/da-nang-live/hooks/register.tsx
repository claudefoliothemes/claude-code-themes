import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'da-nang-live'

const { theme, problems } = makeColors({
  label: 'Da Nang Live',
  only: 'dark',
  roles: { accent: '#f6b545', danger: '#ff6b74', success: '#62d6ae', warning: '#ffdc8f', pro: '#a9b6ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#05070f',
        'surface-1': '#090c17',
        'surface-2': '#0e1220',
        'surface-3': '#151a2b',
        'text-primary': '#f2f3f8',
        'text-secondary': '#cdd2e0',
        'text-muted': '#929bb3',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#04060d', opacity: 0.36 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.7, layers: [{ wave: 'pink', drone: true, gain: 0.17, filter: { type: 'bandpass', hz: 320, to: 900 }, tremolo: { hz: 0.1, depth: 0.7 } }, { wave: 'triangle', notes: ['E4', 'G4', 'A4', 'B4', 'D5', 'E5'], scatter: 0.022, attack: 0.004, release: 1.6, glide: 2, gain: 0.04 }, { wave: 'sine', notes: ['E3', 'B3'], scatter: 0.008, attack: 0.3, release: 4, gain: 0.03 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'pink', attack: 0.03, release: 0.7, gain: 0.13, filter: { type: 'bandpass', hz: 500, to: 2200 } }, { wave: 'sine', notes: ['E3'], glide: 6, attack: 0.02, release: 0.6, gain: 0.12 }] }, send: { reverb: 0.6, layers: [{ wave: 'triangle', notes: ['B4', 'E5'], step: 0.08, attack: 0.003, release: 0.6, gain: 0.13 }] }, done: { reverb: 0.8, layers: [{ wave: 'triangle', notes: ['E4', 'G4', 'B4', 'E5'], step: 0.13, attack: 0.004, release: 1.8, gain: 0.12 }] }, ask: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['A4', 'D5'], step: 0.2, attack: 0.02, release: 1, gain: 0.14 }] }, error: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E3'], glide: -4, attack: 0.01, release: 0.7, gain: 0.25 }] } } }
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
    const still = <Svg source={SCENE} alt="Da Nang at night: at the left a beach with three coconut palms, a string of lamps, and round basket boats under a full moon over the sea, and at the right a golden steel dragon arching along a bridge and breathing fire, with lit city towers behind it, its mirror image in the river, and on the hill above a gold walkway held up by two giant stone hands" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
