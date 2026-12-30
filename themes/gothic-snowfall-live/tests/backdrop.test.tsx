import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'gothic-snowfall-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'gothic-snowfall-live', plugin: 'gothic-snowfall-live', glass: { blur: 0, tint: '#05070f', opacity: 0.34 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
