import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'konbini-night-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'konbini-night-live', plugin: 'konbini-night-live', glass: { blur: 0, tint: '#05070f', opacity: 0.3 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
