import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'see-through-screen-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'see-through-screen-live', plugin: 'see-through-screen-live', glass: { blur: 0, tint: '#0b0d12', opacity: 0.3 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
