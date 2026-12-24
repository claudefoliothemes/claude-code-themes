import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const { theme, problems } = makeColors({
  label: 'Everforest',
  only: 'dark',
  roles: { accent: '#a7c080', danger: '#e67e80', success: '#83c092', warning: '#dbbc7f', pro: '#d699b6' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#2d353b',
        'surface-1': '#30383e',
        'surface-2': '#323b41',
        'surface-3': '#343e44',
        'text-primary': '#e2d6bd',
        'text-secondary': '#d3c6aa',
        'text-muted': '#b3b09a',
      },
    },
  },
})

// A still ground the app draws by itself: no render hook, nothing moving.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { color: '#2d353b' },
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
