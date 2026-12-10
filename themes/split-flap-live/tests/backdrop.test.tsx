import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'split-flap-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'split-flap-live', plugin: 'split-flap-live', glass: { blur: 0, tint: '#06070a', opacity: 0.64 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
