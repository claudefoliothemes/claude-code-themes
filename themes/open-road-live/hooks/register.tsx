import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'open-road-live'

const { theme, problems } = makeColors({
  label: 'Open Road Live',
  only: 'dark',
  roles: { accent: '#f0b23a', danger: '#ff6b6b', success: '#3fbf87', warning: '#ffc24a', pro: '#9aa8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#070a12',
        'surface-1': '#0c111c',
        'surface-2': '#121826',
        'surface-3': '#1a2132',
        'text-primary': '#f2f4f8',
        'text-secondary': '#cdd3df',
        'text-muted': '#949db0',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#070a12', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.4, layers: [{ wave: 'pink', drone: true, gain: 0.12, filter: { type: 'bandpass', hz: 70, to: 130 }, tremolo: { hz: 0.3, depth: 0.25 } }, { wave: 'pink', drone: true, gain: 0.04, filter: { type: 'bandpass', hz: 500, to: 1300 }, tremolo: { hz: 0.07, depth: 0.6 } }, { wave: 'pink', scatter: 0.05, attack: 0.01, release: 0.25, gain: 0.03, filter: { type: 'bandpass', hz: 180, to: 90 } }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['E2'], glide: 7, attack: 0.02, release: 0.6, gain: 0.2 }, { wave: 'pink', filter: { type: 'bandpass', hz: 300, to: 1500 }, attack: 0.03, release: 0.6, gain: 0.14 }] }, send: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['E4', 'B4'], step: 0.07, attack: 0.003, release: 0.25, gain: 0.12 }] }, done: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['E3', 'B3', 'E4', 'G#4'], step: 0.1, attack: 0.004, release: 1, gain: 0.14 }] }, ask: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['B3', 'F#4'], step: 0.17, attack: 0.004, release: 0.6, gain: 0.13 }] }, error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['E2'], glide: -5, attack: 0.005, release: 0.7, gain: 0.26 }] } } }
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
    const still = <Svg source={atLocalTime()} alt="A two-lane desert highway with yellow center dashes running to far mountains under a sunset sky, and beside it a green highway sign on two posts with a short line of encouragement in white capitals under a small plate reading GOOD EVENING" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string; values?: Record<string, number> }> }

    return Shader === undefined ? still : <Shader module="./shader.ts" values={clockHands()}>{still}</Shader>
  })
}
