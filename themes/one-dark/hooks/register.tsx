import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const { theme, problems } = makeColors({
  label: 'One Dark',
  only: 'dark',
  roles: { accent: '#61afef', danger: '#e06c75', success: '#98c379', warning: '#e5c07b', pro: '#c678dd' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#282c34',
        'surface-1': '#2b2f38',
        'surface-2': '#2e323b',
        'surface-3': '#31363f',
        'text-primary': '#dfe3ea',
        'text-secondary': '#bcc3cf',
        'text-muted': '#a0a8b7',
      },
    },
  },
})

// A still ground the app draws by itself: no render hook, nothing moving.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { color: '#282c34' },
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
