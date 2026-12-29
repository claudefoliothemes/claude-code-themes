import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const { theme, problems } = makeColors({
  label: "SynthWave '84",
  only: 'dark',
  roles: { accent: '#ff7edb', danger: '#fe4450', success: '#72f1b8', warning: '#fede5d', pro: '#36f9f6' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#262335',
        'surface-1': '#2c2640',
        'surface-2': '#34294f',
        'surface-3': '#463465',
        'text-primary': '#ffffff',
        'text-secondary': '#d9d5e6',
        'text-muted': '#a8a3c4',
      },
    },
  },
})

// A still ground the app draws by itself: no render hook, nothing moving.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { color: '#262335' },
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
