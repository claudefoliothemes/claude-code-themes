import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'digital-rain-daylight',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'digital-rain-daylight', plugin: 'digital-rain-daylight', glass: { blur: 0, tint: '#f1f6f3', opacity: 0.34 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
