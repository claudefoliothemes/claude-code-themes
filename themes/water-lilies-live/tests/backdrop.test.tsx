import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'water-lilies-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'water-lilies-live', plugin: 'water-lilies-live', glass: { blur: 0, tint: '#f1f6f2', opacity: 0.34 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
