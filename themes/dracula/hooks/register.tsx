import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const { theme, problems } = makeColors({
  label: 'Dracula',
  only: 'dark',
  roles: { accent: '#bd93f9', danger: '#ff6e6e', success: '#50fa7b', warning: '#ffb86c', pro: '#ff79c6' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#282a36',
        'surface-1': '#2c2e3b',
        'surface-2': '#303240',
        'surface-3': '#383a4a',
        'text-primary': '#f8f8f2',
        'text-secondary': '#d6d7dc',
        'text-muted': '#a7b0d0',
      },
    },
  },
})

// A still ground the app draws by itself: no render hook, nothing moving.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { color: '#282a36' },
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
