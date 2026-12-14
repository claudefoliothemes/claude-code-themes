import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'circuit-board-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'circuit-board-live', plugin: 'circuit-board-live', glass: { blur: 0, tint: '#020b0d', opacity: 0.42 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
