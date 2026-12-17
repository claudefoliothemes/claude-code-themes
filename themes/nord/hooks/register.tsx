import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const { theme, problems } = makeColors({
  label: 'Nord',
  only: 'dark',
  roles: { accent: '#88c0d0', danger: '#e08c95', success: '#a3be8c', warning: '#ebcb8b', pro: '#c9a6c3' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#2e3440',
        'surface-1': '#303643',
        'surface-2': '#313845',
        'surface-3': '#333947',
        'text-primary': '#eceff4',
        'text-secondary': '#d8dee9',
        'text-muted': '#b4bdcd',
      },
    },
  },
})

// A still ground the app draws by itself: no render hook, nothing moving.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { color: '#2e3440' },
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
}
