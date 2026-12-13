import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'art-deco-live'

const { theme, problems } = makeColors({
  label: 'Art Deco Live',
  only: 'dark',
  roles: { accent: '#e2b866', danger: '#ff6b6b', success: '#7fd9a0', warning: '#ffd98a', pro: '#c9b8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b0a08',
        'surface-1': '#100e0b',
        'surface-2': '#16130f',
        'surface-3': '#1c1913',
        'text-primary': '#f4efe2',
        'text-secondary': '#d6cfbf',
        'text-muted': '#9c9484',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#070605', opacity: 0.44 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.8, layers: [{ wave: 'sine', drone: true, notes: ['D2'], gain: 0.06 }, { wave: 'pink', drone: true, gain: 0.08, filter: { type: 'bandpass', hz: 160, to: 420 }, tremolo: { hz: 0.05, depth: 0.5 } }, { wave: 'sine', notes: ['D4', 'F#4', 'A4', 'C#5', 'E5', 'A5'], scatter: 0.018, attack: 0.004, release: 3.2, gain: 0.06, tremolo: { hz: 5.5, depth: 0.35 } }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['A5', 'E6'], glide: -2, attack: 0.003, release: 0.5, gain: 0.16 }, { wave: 'pink', attack: 0.004, release: 0.2, gain: 0.08, filter: { type: 'bandpass', hz: 1100 } }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'A5', 'E6'], step: 0.08, attack: 0.004, release: 0.6, gain: 0.15 }] }, done: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['D5', 'A5', 'E6'], step: 0.14, attack: 0.008, release: 1.8, gain: 0.14 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['A5', 'E6'], step: 0.2, attack: 0.004, release: 0.9, gain: 0.16 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="An Art Deco poster in gold lines on black: a symmetrical skyline of stepped skyscrapers with spires and lit windows, a sunburst of rays behind them under a beaded arc, and a border of scalloped fan shapes along the bottom" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
