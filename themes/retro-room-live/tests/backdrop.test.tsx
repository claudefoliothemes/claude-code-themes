import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'retro-room-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'retro-room-live', plugin: 'retro-room-live', glass: { blur: 0, tint: '#1a1320', opacity: 0.45 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
