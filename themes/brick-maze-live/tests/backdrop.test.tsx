import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'brick-maze-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'brick-maze-live', plugin: 'brick-maze-live', glass: { blur: 0, tint: '#070616', opacity: 0.46 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
