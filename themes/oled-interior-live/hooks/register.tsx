import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'oled-interior-live'

const { theme, problems } = makeColors({
  label: 'OLED Interior Live',
  only: 'dark',
  roles: { accent: '#f0a878', danger: '#ff6f7d', success: '#63dcae', warning: '#f0c26a', pro: '#a9a2ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#09090c',
        'surface-1': '#0f0f13',
        'surface-2': '#15151b',
        'surface-3': '#1d1d24',
        'text-primary': '#f6f3f0',
        'text-secondary': '#d3cfcd',
        'text-muted': '#9d9996',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#060608', opacity: 0.28 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.4, layers: [{ wave: 'pink', drone: true, gain: 0.16, filter: { type: 'bandpass', hz: 420, to: 520 }, tremolo: { hz: 0.07, depth: 0.25 } }, { wave: 'sine', drone: true, notes: ['D2'], gain: 0.03, tremolo: { hz: 0.09, depth: 0.4 } }, { wave: 'sine', notes: ['D6', 'F#6', 'A6', 'C#7'], scatter: 0.022, attack: 0.002, release: 1.4, gain: 0.022 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'A5', 'D6', 'F#6'], step: 0.03, attack: 0.002, release: 0.5, gain: 0.08 }] }, send: { reverb: 0.35, layers: [{ wave: 'sine', notes: ['A5', 'D6'], step: 0.05, attack: 0.002, release: 0.2, gain: 0.12 }] }, done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'F#5', 'A5', 'D6'], step: 0.09, attack: 0.003, release: 0.8, gain: 0.13 }] }, ask: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A5', 'E6'], step: 0.15, attack: 0.003, release: 0.5, gain: 0.13 }] }, error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['D2'], glide: -5, attack: 0.005, release: 0.6, gain: 0.27 }] } } }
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
    const still = <Svg source={SCENE} alt="The inside of an OLED monitor in black, copper, and gold: copper heat pipes through metal fins, a black circuit board with a copper shield, a small round blower, and silver ribbon cables, behind glowing red, blue, and green diamond pixels" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
