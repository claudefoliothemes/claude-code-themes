import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'banknote-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'banknote-live', plugin: 'banknote-live', glass: { blur: 0, tint: '#06100c', opacity: 0.28 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
