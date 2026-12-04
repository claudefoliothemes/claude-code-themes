import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'cat-cafe-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'cat-cafe-live', plugin: 'cat-cafe-live', glass: { blur: 0, tint: '#1b1826', opacity: 0.45 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
