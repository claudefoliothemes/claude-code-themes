import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'felt-farm-live'

const { theme, problems } = makeColors({
  label: 'Felt Farm Live',
  only: 'dark',
  roles: { accent: '#f2c46a', danger: '#f2707a', success: '#7bd09a', warning: '#f4b860', pro: '#b59cf2' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a0d1a',
        'surface-1': '#0f1324',
        'surface-2': '#151a2e',
        'surface-3': '#1c2239',
        'text-primary': '#f7f3ea',
        'text-secondary': '#d3d2dc',
        'text-muted': '#9da0b6',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#070914', opacity: 0.26 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.35, layers: [{ wave: 'pink', drone: true, gain: 0.16, filter: { type: 'bandpass', hz: 320, to: 620 }, tremolo: { hz: 0.07, depth: 0.7 } }, { wave: 'triangle', notes: ['G4', 'A4', 'B4', 'D5', 'E5', 'G5'], scatter: 0.05, attack: 0.002, release: 0.5, gain: 0.05 }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'pink', filter: { type: 'bandpass', hz: 400, to: 1300 }, attack: 0.1, release: 0.5, gain: 0.2 }, { wave: 'triangle', notes: ['D5', 'G5'], step: 0.06, attack: 0.002, release: 0.25, gain: 0.1 }] }, send: { reverb: 0.25, layers: [{ wave: 'triangle', notes: ['G5', 'B5'], step: 0.07, attack: 0.002, release: 0.2, gain: 0.12 }] }, done: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['G4', 'B4', 'D5', 'G5'], step: 0.1, attack: 0.002, release: 0.5, gain: 0.14 }] }, ask: { reverb: 0.35, layers: [{ wave: 'triangle', notes: ['D5', 'A5'], step: 0.16, attack: 0.002, release: 0.4, gain: 0.13 }] }, error: { reverb: 0.25, layers: [{ wave: 'triangle', notes: ['G2'], glide: -5, attack: 0.005, release: 0.6, gain: 0.26 }] } } }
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
    const still = <Svg source={SCENE} alt="A countryside made of felt at dusk: a cream button moon, clouds hanging on threads, a patchwork of stitched fields, a stream, white sheep by a fence, a windmill, and a red barn with a lit window" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
