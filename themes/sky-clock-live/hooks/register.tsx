import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'sky-clock-live'

const { theme, problems } = makeColors({
  label: 'Sky Clock Live',
  only: 'dark',
  roles: { accent: '#f2b05e', danger: '#ff6b78', success: '#5fd39a', warning: '#f7c95c', pro: '#9aa8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0f1626',
        'surface-1': '#131b2e',
        'surface-2': '#172036',
        'surface-3': '#1b253c',
        'text-primary': '#eef2f8',
        'text-secondary': '#c8d1e0',
        'text-muted': '#95a1b6',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0f1626', opacity: 0.5 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.7, layers: [{ wave: 'pink', drone: true, gain: 0.26, filter: { type: 'bandpass', hz: 260, to: 620 }, tremolo: { hz: 0.06, depth: 0.6 } }, { wave: 'sine', notes: ['G3', 'D4', 'G4'], scatter: 0.022, attack: 0.6, release: 3.4, gain: 0.08 }, { wave: 'sine', notes: ['D5', 'G5', 'A5', 'B5', 'D6'], scatter: 0.028, attack: 0.02, release: 2.2, gain: 0.05 }] }, cues: { click: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['G4', 'B4', 'D5', 'G5'], step: 0.06, attack: 0.008, release: 1.2, gain: 0.13 }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'G5'], step: 0.08, attack: 0.004, release: 0.45, gain: 0.15 }] }, done: { reverb: 0.8, layers: [{ wave: 'sine', notes: ['G4', 'B4', 'D5', 'G5'], step: 0.14, attack: 0.01, release: 1.8, gain: 0.13 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['B4', 'E5'], step: 0.22, attack: 0.01, release: 0.9, gain: 0.16 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['G3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.26 }] } } }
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


// Where this computer's time of day stands on a 24-hour dial, midnight at the top, as the two
// parts of its direction (across, then up), which is what the shader's `values` take.
const clockHands = (): { dayX: number; dayY: number } => {
  const now = new Date()
  const turn = ((now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600) / 24) * 2 * Math.PI

  return { dayX: Math.sin(turn), dayY: Math.cos(turn) }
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
    const still = <Svg source={atLocalTime()} alt="A valley of green hills and pines with a small cabin, under a sky that follows the time of day: blue with white clouds at noon, orange and violet at sunset, and a starry night with a full moon" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string; values?: Record<string, number> }> }

    return Shader === undefined ? still : <Shader module="./shader.ts" values={clockHands()}>{still}</Shader>
  })
}
