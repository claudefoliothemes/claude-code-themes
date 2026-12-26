import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'good-vibes-live'

const { theme, problems } = makeColors({
  label: 'Good Vibes Live',
  only: 'dark',
  roles: { accent: '#f0a23c', danger: '#ff6b7a', success: '#46c2b0', warning: '#ffc24a', pro: '#e77aa0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#150b12',
        'surface-1': '#1b1017',
        'surface-2': '#22151d',
        'surface-3': '#2a1b24',
        'text-primary': '#fbf1e4',
        'text-secondary': '#e2d0c8',
        'text-muted': '#a8959a',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#150b12', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.6, layers: [{ wave: 'pink', drone: true, gain: 0.1, filter: { type: 'bandpass', hz: 160, to: 300 }, tremolo: { hz: 0.07, depth: 0.4 } }, { wave: 'triangle', notes: ['E3', 'A3', 'C#4', 'E4', 'F#4', 'A4'], scatter: 0.03, attack: 0.08, release: 2.6, gain: 0.06 }, { wave: 'sine', notes: ['A4', 'C#5', 'E5', 'F#5'], scatter: 0.02, attack: 0.02, release: 2, gain: 0.04 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['A4', 'C#5', 'E5'], step: 0.06, attack: 0.004, release: 0.6, gain: 0.13 }] }, send: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['E4', 'A4'], step: 0.08, attack: 0.004, release: 0.4, gain: 0.13 }] }, done: { reverb: 0.7, layers: [{ wave: 'triangle', notes: ['A3', 'C#4', 'E4', 'A4', 'C#5'], step: 0.1, attack: 0.005, release: 1.4, gain: 0.13 }] }, ask: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['F#4', 'C#5'], step: 0.18, attack: 0.005, release: 0.7, gain: 0.13 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A2'], glide: -5, attack: 0.01, release: 0.6, gain: 0.26 }] } } }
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
    const still = <Svg source={atLocalTime()} alt="A dark plum wall with a wavy ribbon of pink, orange, mustard, cream, and teal stripes curving round the chat, a sun of colored rings in the top corner, white daisies, and the words NEW DAY, NEW CHANCE TO MAKE IT WORK in thick cream letters with a stacked shadow under GOOD MORNING" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string; values?: Record<string, number> }> }

    return Shader === undefined ? still : <Shader module="./shader.ts" values={clockHands()}>{still}</Shader>
  })
}
