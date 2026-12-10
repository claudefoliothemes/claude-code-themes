import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'ocean-dusk-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'ocean-dusk-live', plugin: 'ocean-dusk-live', glass: { blur: 0, tint: '#0a0a18', opacity: 0.46 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
