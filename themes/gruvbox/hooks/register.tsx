import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const { theme, problems } = makeColors({
  label: 'Gruvbox',
  only: 'dark',
  roles: { accent: '#fe8019', danger: '#fb6a5a', success: '#b8bb26', warning: '#fabd2f', pro: '#d3869b' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#282828',
        'surface-1': '#2d2c2c',
        'surface-2': '#33302f',
        'surface-3': '#3a3735',
        'text-primary': '#ebdbb2',
        'text-secondary': '#d5c4a1',
        'text-muted': '#bdae93',
      },
    },
  },
})

// A still ground the app draws by itself: no render hook, nothing moving.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { color: '#282828' },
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
