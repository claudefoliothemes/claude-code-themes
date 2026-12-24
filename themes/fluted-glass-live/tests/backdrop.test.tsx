import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'fluted-glass-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'fluted-glass-live', plugin: 'fluted-glass-live', glass: { blur: 0, tint: '#06070f', opacity: 0.36 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
