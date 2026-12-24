import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'star-trails-live'

const { theme, problems } = makeColors({
  label: 'Star Trails Live',
  only: 'dark',
  roles: { accent: '#ffb866', danger: '#ff6f63', success: '#76d6b4', warning: '#ffd280', pro: '#9db4ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#090c18',
        'surface-1': '#0e1220',
        'surface-2': '#13182a',
        'surface-3': '#1a2035',
        'text-primary': '#f4f2ee',
        'text-secondary': '#cdd1e0',
        'text-muted': '#979eb6',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#060914', opacity: 0.32 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.75, layers: [{ wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 180, to: 420 }, tremolo: { hz: 0.06, depth: 0.8 } }, { wave: 'sine', notes: ['G2', 'D3', 'A3'], scatter: 0.014, attack: 1.2, release: 4, gain: 0.08 }, { wave: 'sine', notes: ['B4', 'D5', 'F#5', 'A5'], scatter: 0.018, attack: 0.05, release: 3, gain: 0.04 }] }, cues: { click: { reverb: 0.4, layers: [{ wave: 'pink', filter: { type: 'bandpass', hz: 2400, to: 1200 }, attack: 0.001, release: 0.05, gain: 0.22 }, { wave: 'sine', notes: ['D5'], attack: 0.004, release: 1.2, gain: 0.08 }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['A4'], glide: 7, attack: 0.01, release: 0.45, gain: 0.13 }] }, done: { reverb: 0.75, layers: [{ wave: 'sine', notes: ['G4', 'B4', 'D5', 'A5'], step: 0.13, attack: 0.01, release: 1.6, gain: 0.12 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['D5', 'A5'], step: 0.2, attack: 0.006, release: 0.9, gain: 0.13 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['G2'], glide: -5, attack: 0.008, release: 0.8, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="Long arcs of starlight circling over dark mountain ridges at dusk, with a glowing orange tent on a slope and a winding road drawn in gold and red car light trails" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
