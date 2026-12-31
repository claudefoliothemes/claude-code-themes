import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'london-live'

const { theme, problems } = makeColors({
  label: 'London Live',
  only: 'dark',
  roles: { accent: '#f0b45c', danger: '#ff6b6b', success: '#6fd3a4', warning: '#ffd27a', pro: '#b7a4ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#08070f',
        'surface-1': '#0d0b17',
        'surface-2': '#131020',
        'surface-3': '#1a172b',
        'text-primary': '#f4f1f8',
        'text-secondary': '#d0cbdc',
        'text-muted': '#9a94ad',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#06050c', opacity: 0.36 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.8, layers: [{ wave: 'pink', drone: true, gain: 0.19, filter: { type: 'bandpass', hz: 1400, to: 2600 }, tremolo: { hz: 0.1, depth: 0.3 } }, { wave: 'pink', scatter: 0.6, attack: 0.001, release: 0.04, gain: 0.028, filter: { type: 'bandpass', hz: 3200 } }, { wave: 'sine', drone: true, notes: ['E2'], gain: 0.04, tremolo: { hz: 0.05, depth: 0.5 } }, { wave: 'sine', notes: ['G#4', 'F#4', 'E4', 'B3'], scatter: 0.012, attack: 0.006, release: 4.5, gain: 0.045 }] }, cues: { click: { reverb: 0.9, layers: [{ wave: 'sine', notes: ['E3'], attack: 0.004, release: 3.2, gain: 0.2 }, { wave: 'sine', notes: ['B4'], attack: 0.004, release: 1.2, gain: 0.05 }] }, send: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['B4', 'E5'], step: 0.09, attack: 0.004, release: 0.8, gain: 0.13 }] }, done: { reverb: 0.9, layers: [{ wave: 'sine', notes: ['G#4', 'F#4', 'E4', 'B3'], step: 0.22, attack: 0.006, release: 2.4, gain: 0.12 }] }, ask: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['E4', 'G#4'], step: 0.22, attack: 0.005, release: 1.2, gain: 0.14 }] }, error: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['E3'], glide: -5, attack: 0.01, release: 0.8, gain: 0.26 }] } } }
// Set once a Claude Code from before theme sound has refused it.
let isSoundRefused = false

// The scene's sky runs one 24-hour cycle, built to start at noon. Start it at the local time of
// day instead, so dawn, sunset and night match this computer's clock. Each render (session start,
// a client attaching) reads the clock again; between renders the CSS keeps time by itself.
const CLOCK_MARK = '-43200.01s'
const atLocalTime = (): string => {
  const now = new Date()
  const seconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()

  return SCENE.split(CLOCK_MARK).join(`-${seconds}s`)
}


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
    const still = <Svg source={atLocalTime()} alt="London at night in the rain from across the Thames: at the left Big Ben with a lit clock face beside the London Eye and Westminster Bridge with a red double-decker bus on it, at the right Tower Bridge with the Shard behind it, all mirrored in the river, and in front an old street lamp and a red telephone box" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string; values?: Record<string, number> }> }

    return Shader === undefined ? still : <Shader module="./shader.ts" values={clockHands()}>{still}</Shader>
  })
}
