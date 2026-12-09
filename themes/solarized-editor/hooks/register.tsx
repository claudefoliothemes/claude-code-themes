import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const { theme, problems } = makeColors({
  label: 'Solarized Editor',
  only: 'dark',
  roles: { accent: '#2aa198', danger: '#f0605d', success: '#a4b82a', warning: '#d2a21a', pro: '#8c90dd' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#002b36',
        'surface-1': '#04323d',
        'surface-2': '#073642',
        'surface-3': '#0d4250',
        'text-primary': '#d5dcdc',
        'text-secondary': '#a9b7b7',
        'text-muted': '#8fa3a5',
      },
    },
  },
})

// A still ground the app draws by itself: no render hook, nothing moving.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { color: '#002b36' },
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
