import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'tokyo-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'tokyo-live', plugin: 'tokyo-live', glass: { blur: 0, tint: '#120a1c', opacity: 0.4 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
