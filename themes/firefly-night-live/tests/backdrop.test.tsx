import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'firefly-night-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'firefly-night-live', plugin: 'firefly-night-live', glass: { blur: 0, tint: '#040d0e', opacity: 0.4 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
