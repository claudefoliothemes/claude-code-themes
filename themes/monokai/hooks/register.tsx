import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const { theme, problems } = makeColors({
  label: 'Monokai',
  only: 'dark',
  roles: { accent: '#66d9ef', danger: '#f92672', success: '#a6e22e', warning: '#e6db74', pro: '#ae81ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#272822',
        'surface-1': '#2d2e27',
        'surface-2': '#34352f',
        'surface-3': '#3e3d32',
        'text-primary': '#f8f8f2',
        'text-secondary': '#d9d9ce',
        'text-muted': '#a8a48e',
      },
    },
  },
})

// A still ground the app draws by itself: no render hook, nothing moving.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { color: '#272822' },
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
