import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'letter-board-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'letter-board-live', plugin: 'letter-board-live', glass: { blur: 0, tint: '#14111f', opacity: 0.42 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
