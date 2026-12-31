import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'da-nang-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'da-nang-live', plugin: 'da-nang-live', glass: { blur: 0, tint: '#04060d', opacity: 0.36 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
