import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'vaporwave-desktop'

const { theme, problems } = makeColors({
  label: 'Vaporwave Desktop',
  only: 'dark',
  roles: { accent: '#ff6ad0', danger: '#ff5a6e', success: '#3aff9a', warning: '#ffe14a', pro: '#3ae8ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1a0e3c',
        'surface-1': '#201244',
        'surface-2': '#26174c',
        'surface-3': '#2c1c54',
        'text-primary': '#fbf0ff',
        'text-secondary': '#e0d0ec',
        'text-muted': '#aa9abc',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#1a0e3c', opacity: 0.5 } },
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

    return <Svg source={SCENE} alt="A retro 90s desktop with gray windows for a paint program, a notepad, a starfield, and a copy dialog over a pink and purple vaporwave wallpaper with a striped sun, palms, and a neon grid" />
  })
}
