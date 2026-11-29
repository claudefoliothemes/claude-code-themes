import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'capybara-onsen'

const { theme, problems } = makeColors({
  label: 'Capybara Hot Spring',
  only: 'dark',
  roles: { accent: '#ffae2a', danger: '#ff5a5a', success: '#62d0c0', warning: '#ffd24a', pro: '#b8a6ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#141a36',
        'surface-1': '#191f3e',
        'surface-2': '#1e2546',
        'surface-3': '#232a4e',
        'text-primary': '#f4f6fd',
        'text-secondary': '#d2d8ec',
        'text-muted': '#9aa2c0',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#141a36', opacity: 0.5 } },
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

    return <Svg source={SCENE} alt="Pixel-art capybaras sitting chin-deep in a turquoise hot spring pool in the snow, one with a yuzu on its head and one with a towel, with a stone lantern, paper lanterns, and a bamboo fence" />
  })
}
