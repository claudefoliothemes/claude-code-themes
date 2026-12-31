import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'great-wall-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'great-wall-live', plugin: 'great-wall-live', glass: { blur: 0, tint: '#07060f', opacity: 0.34 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
