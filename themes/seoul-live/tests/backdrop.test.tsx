import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'seoul-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'seoul-live', plugin: 'seoul-live', glass: { blur: 0, tint: '#080c1e', opacity: 0.4 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
