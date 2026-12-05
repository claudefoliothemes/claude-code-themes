import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'sakura-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'sakura-live', plugin: 'sakura-live', glass: { blur: 0, tint: '#140a1c', opacity: 0.42 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
