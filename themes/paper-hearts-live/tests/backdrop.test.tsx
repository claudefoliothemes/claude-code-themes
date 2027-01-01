import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'paper-hearts-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'paper-hearts-live', plugin: 'paper-hearts-live', glass: { blur: 0, tint: '#fdf6f5', opacity: 0.34 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
