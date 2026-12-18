import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'digital-rain-v2',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'digital-rain-v2', plugin: 'digital-rain-v2', glass: { blur: 0, tint: '#030c10', opacity: 0.42 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
