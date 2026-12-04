import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'lofi-rain-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'lofi-rain-live', plugin: 'lofi-rain-live', glass: { blur: 0, tint: '#0b0c16', opacity: 0.45 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
