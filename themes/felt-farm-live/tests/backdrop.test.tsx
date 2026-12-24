import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'felt-farm-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'felt-farm-live', plugin: 'felt-farm-live', glass: { blur: 0, tint: '#070914', opacity: 0.26 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
