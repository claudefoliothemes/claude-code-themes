import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const { theme, problems } = makeColors({
  label: 'Kanagawa',
  only: 'dark',
  roles: { accent: '#7e9cd8', danger: '#e46876', success: '#98bb6c', warning: '#ff9e3b', pro: '#957fb8' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1f1f28',
        'surface-1': '#24242f',
        'surface-2': '#2a2a37',
        'surface-3': '#363646',
        'text-primary': '#dcd7ba',
        'text-secondary': '#c8c093',
        'text-muted': '#9d9880',
      },
    },
  },
})

// A still ground the app draws by itself: no render hook, nothing moving.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { color: '#1f1f28' },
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
