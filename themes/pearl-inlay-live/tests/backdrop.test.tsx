import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'pearl-inlay-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'pearl-inlay-live', plugin: 'pearl-inlay-live', glass: { blur: 0, tint: '#070506', opacity: 0.28 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
