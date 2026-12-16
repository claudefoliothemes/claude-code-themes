import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'space-age-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'space-age-live', plugin: 'space-age-live', glass: { blur: 0, tint: '#05110f', opacity: 0.4 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
