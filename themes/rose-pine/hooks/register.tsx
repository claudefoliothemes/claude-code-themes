import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const { theme, problems } = makeColors({
  label: 'Rosé Pine',
  only: 'dark',
  roles: { accent: '#c4a7e7', danger: '#eb6f92', success: '#9ccfd8', warning: '#f6c177', pro: '#ebbcba' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#191724',
        'surface-1': '#1f1d2d',
        'surface-2': '#252239',
        'surface-3': '#39364a',
        'text-primary': '#e0def4',
        'text-secondary': '#c5c2da',
        'text-muted': '#a5a1bd',
      },
    },
  },
})

// A still ground the app draws by itself: no render hook, nothing moving.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { color: '#191724' },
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
