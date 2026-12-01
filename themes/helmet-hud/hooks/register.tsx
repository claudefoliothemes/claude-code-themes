import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'helmet-hud'

const { theme, problems } = makeColors({
  label: 'Helmet HUD',
  only: 'dark',
  roles: { accent: '#3ad8ff', danger: '#ff5a4a', success: '#4af0b0', warning: '#ffc04a', pro: '#ffb347' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#040a12',
        'surface-1': '#07101a',
        'surface-2': '#0a1622',
        'surface-3': '#0d1c2a',
        'text-primary': '#e8f8ff',
        'text-secondary': '#bcd8e8',
        'text-muted': '#84a4b8',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#03080f', opacity: 0.42 } },
}

// The theme stands for the session; re-send it when a client attaches so one that joined late gets it.
async function applyLook($: EngineInterface): Promise<void> {
  const set = await $.theme.set(LOOK)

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

    return <Svg source={SCENE} alt="A dark sci-fi heads-up display with a large dial of cyan rings around a bright core, a compass tape, an altitude ladder, system bars, a radar, an amber target box, and readouts" />
  })
}
