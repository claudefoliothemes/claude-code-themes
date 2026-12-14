import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'low-poly-live'

const { theme, problems } = makeColors({
  label: 'Low Poly Live',
  only: 'dark',
  roles: { accent: '#ff9d72', danger: '#ff6b6b', success: '#7fd9a0', warning: '#ffd98a', pro: '#c9a8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#120c26',
        'surface-1': '#17102e',
        'surface-2': '#1d1537',
        'surface-3': '#241a41',
        'text-primary': '#f5eff7',
        'text-secondary': '#d8cfe0',
        'text-muted': '#a094b3',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0d0920', opacity: 0.45 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.85, layers: [{ wave: 'sine', drone: true, notes: ['A2'], gain: 0.05 }, { wave: 'pink', drone: true, gain: 0.1, filter: { type: 'bandpass', hz: 220, to: 620 }, tremolo: { hz: 0.05, depth: 0.6 } }, { wave: 'sine', notes: ['A4', 'C#5', 'E5', 'F#5', 'A5', 'C#6'], scatter: 0.016, attack: 0.01, release: 3.6, gain: 0.06 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E5', 'A5'], glide: -2, attack: 0.003, release: 0.5, gain: 0.16 }, { wave: 'pink', attack: 0.004, release: 0.2, gain: 0.08, filter: { type: 'bandpass', hz: 1100 } }] }, send: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['A4', 'E5', 'A5'], step: 0.08, attack: 0.004, release: 0.6, gain: 0.15 }] }, done: { reverb: 0.7, layers: [{ wave: 'sine', notes: ['A4', 'E5', 'A5'], step: 0.14, attack: 0.008, release: 1.8, gain: 0.14 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['E5', 'A5'], step: 0.2, attack: 0.004, release: 0.9, gain: 0.16 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.28 }] } } }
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
    const still = <Svg source={SCENE} alt="A low-poly landscape made of flat triangles: a purple and orange dusk sky, an orange sun low on the left, ranges of faceted mountains with pink sunlit slopes, and a dark lake with an orange reflection" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
