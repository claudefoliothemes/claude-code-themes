import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'star-trails-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'star-trails-live', plugin: 'star-trails-live', glass: { blur: 0, tint: '#060914', opacity: 0.32 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
