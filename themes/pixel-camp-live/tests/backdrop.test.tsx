import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'pixel-camp-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'pixel-camp-live', plugin: 'pixel-camp-live', glass: { blur: 0, tint: '#131b21', opacity: 0.44 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
