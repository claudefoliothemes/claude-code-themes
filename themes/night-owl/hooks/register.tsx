import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const { theme, problems } = makeColors({
  label: 'Night Owl',
  only: 'dark',
  roles: { accent: '#82aaff', danger: '#ef5350', success: '#22da6e', warning: '#ffcb8b', pro: '#c792ea' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#011627',
        'surface-1': '#071f33',
        'surface-2': '#0b2942',
        'surface-3': '#1d3b53',
        'text-primary': '#d6deeb',
        'text-secondary': '#b5c4d6',
        'text-muted': '#89a4bb',
      },
    },
  },
})

// A still ground the app draws by itself: no render hook, nothing moving.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { color: '#011627' },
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
