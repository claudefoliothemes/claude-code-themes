import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const { theme, problems } = makeColors({
  label: 'Dark Editor',
  only: 'dark',
  roles: { accent: '#3794ff', danger: '#f14c4c', success: '#89d185', warning: '#cca700', pro: '#c586c0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1e1e1e',
        'surface-1': '#252526',
        'surface-2': '#2d2d30',
        'surface-3': '#333333',
        'text-primary': '#d4d4d4',
        'text-secondary': '#bbbbbb',
        'text-muted': '#a0a0a0',
      },
    },
  },
})

// A still ground the app draws by itself: no render hook, nothing moving.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { color: '#1e1e1e' },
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
