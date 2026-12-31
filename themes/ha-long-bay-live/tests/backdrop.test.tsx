import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'ha-long-bay-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'ha-long-bay-live', plugin: 'ha-long-bay-live', glass: { blur: 0, tint: '#04090e', opacity: 0.36 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
