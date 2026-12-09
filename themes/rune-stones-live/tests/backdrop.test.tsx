import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'rune-stones-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'rune-stones-live', plugin: 'rune-stones-live', glass: { blur: 0, tint: '#060d14', opacity: 0.4 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
