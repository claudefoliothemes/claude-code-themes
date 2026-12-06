import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'kyoto-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'kyoto-live', plugin: 'kyoto-live', glass: { blur: 0, tint: '#1a1016', opacity: 0.45 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
