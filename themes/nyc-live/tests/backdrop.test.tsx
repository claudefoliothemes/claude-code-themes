import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'nyc-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'nyc-live', plugin: 'nyc-live', glass: { blur: 0, tint: '#100d1e', opacity: 0.4 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
