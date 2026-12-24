import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'halftone-night-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'halftone-night-live', plugin: 'halftone-night-live', glass: { blur: 0, tint: '#0c0b13', opacity: 0.34 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
