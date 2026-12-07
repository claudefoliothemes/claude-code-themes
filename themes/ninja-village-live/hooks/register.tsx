import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'ninja-village-live'

const { theme, problems } = makeColors({
  label: 'Ninja Village Live',
  only: 'dark',
  roles: { accent: '#ffb04a', danger: '#ff7a7a', success: '#8fdc9c', warning: '#ffc56b', pro: '#c4a8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#17111f',
        'surface-1': '#1d1627',
        'surface-2': '#241c30',
        'surface-3': '#2b2239',
        'text-primary': '#f6efe6',
        'text-secondary': '#d9cdc4',
        'text-muted': '#a3958f',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#140f1c', opacity: 0.42 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.6, layers: [{ wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 260, to: 620 }, tremolo: { hz: 0.07, depth: 0.5 } }, { wave: 'sine', notes: ['D5', 'F5', 'G5', 'A5', 'C6'], scatter: 0.05, attack: 0.004, release: 1.6, gain: 0.08 }, { wave: 'sine', notes: ['D3'], scatter: 0.008, attack: 0.01, release: 3.2, gain: 0.1 }] }, cues: { click: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A5', 'C6', 'D6'], attack: 0.003, release: 0.4, gain: 0.16 }] }, send: { reverb: 0.4, layers: [{ wave: 'pink', attack: 0.03, release: 0.3, gain: 0.2, filter: { type: 'bandpass', hz: 700, to: 2200 } }, { wave: 'sine', notes: ['D5', 'A5'], step: 0.08, attack: 0.003, release: 0.4, gain: 0.14 }] }, done: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['D5', 'F5', 'A5', 'D6'], step: 0.12, attack: 0.004, release: 1.4, gain: 0.15 }] }, ask: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['A5', 'G5', 'A5'], step: 0.14, attack: 0.003, release: 0.6, gain: 0.16 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -4, attack: 0.01, release: 0.8, gain: 0.3 }] } } }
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
    const still = <Svg source={SCENE} alt="An anime-style village at dusk under an orange sandstone cliff with five large carved stone faces, trees along the cliff top, colorful tiled rooftops with lit windows, a green-roofed tower, and a string of glowing paper lanterns" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
