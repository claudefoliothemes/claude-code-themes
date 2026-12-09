import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'new-year-live'

const { theme, problems } = makeColors({
  label: 'New Year Live',
  only: 'dark',
  roles: { accent: '#ffd15c', danger: '#ff6b7a', success: '#7fe0a0', warning: '#ffb84d', pro: '#c9a6ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b0819',
        'surface-1': '#100c22',
        'surface-2': '#16112c',
        'surface-3': '#1c1636',
        'text-primary': '#f6f1ff',
        'text-secondary': '#d4cbe6',
        'text-muted': '#9d93b8',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0a0718', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.7, layers: [{ wave: 'pink', drone: true, gain: 0.16, filter: { type: 'bandpass', hz: 300, to: 900 }, tremolo: { hz: 0.09, depth: 0.5 } }, { wave: 'pink', scatter: 0.28, attack: 0.004, release: 0.9, gain: 0.16, filter: { type: 'lowpass', hz: 140 } }, { wave: 'pink', scatter: 0.5, attack: 0.001, release: 0.05, gain: 0.05, filter: { type: 'bandpass', hz: 3600 } }, { wave: 'sine', notes: ['C6', 'E6', 'G6'], scatter: 0.02, attack: 0.003, release: 2, gain: 0.05 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'pink', attack: 0.003, release: 0.5, gain: 0.3, filter: { type: 'lowpass', hz: 180 } }, { wave: 'pink', attack: 0.001, release: 0.25, gain: 0.12, filter: { type: 'bandpass', hz: 3200 } }] }, send: { reverb: 0.5, layers: [{ wave: 'pink', attack: 0.05, release: 0.35, gain: 0.2, filter: { type: 'bandpass', hz: 600, to: 2600 } }] }, done: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.12, attack: 0.004, release: 1.8, gain: 0.15 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['G5', 'E5', 'G5'], step: 0.14, attack: 0.003, release: 0.7, gain: 0.16 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['C3'], glide: -4, attack: 0.01, release: 0.8, gain: 0.28 }] } } }
// Set once a Claude Code from before theme sound has refused it.
let isSoundRefused = false


// Where the scene's clock hands point at this computer's time: each hand as the two parts of its
// direction (across, then up), which is what the shader's `values` take.
const clockHands = (): { hourX: number; hourY: number; minuteX: number; minuteY: number } => {
  const now = new Date()
  const minute = now.getMinutes() + now.getSeconds() / 60
  const hourTurn = (((now.getHours() % 12) + minute / 60) / 12) * 2 * Math.PI
  const minuteTurn = (minute / 60) * 2 * Math.PI

  return { hourX: Math.sin(hourTurn), hourY: Math.cos(hourTurn), minuteX: Math.sin(minuteTurn), minuteY: Math.cos(minuteTurn) }
}
// Set once the minute timer is running, so a second session.start does not start another.
let isTicking = false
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
    if (!isTicking) {
      isTicking = true
      $.clock.every(60_000, () => $.ui.invalidate('ui.render'))
    }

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
    const still = <Svg source={SCENE} alt="Fireworks bursting in gold, green, and violet over a night skyline, with a lit HAPPY NEW YEAR sign at the left and a clock tower with a glowing face at the right" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string; values?: Record<string, number> }> }

    return Shader === undefined ? still : <Shader module="./shader.ts" values={clockHands()}>{still}</Shader>
  })
}
