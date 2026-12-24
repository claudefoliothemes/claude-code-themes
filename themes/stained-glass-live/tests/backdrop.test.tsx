import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'stained-glass-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'stained-glass-live', plugin: 'stained-glass-live', glass: { blur: 0, tint: '#0a0a12', opacity: 0.34 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
