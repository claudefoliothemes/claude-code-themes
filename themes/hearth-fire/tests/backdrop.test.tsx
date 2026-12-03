import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'hearth-fire',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'hearth-fire', plugin: 'hearth-fire', glass: { blur: 0, tint: '#140a07', opacity: 0.55 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
