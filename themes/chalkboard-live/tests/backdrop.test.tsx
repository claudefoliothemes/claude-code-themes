import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'chalkboard-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'chalkboard-live', plugin: 'chalkboard-live', glass: { blur: 0, tint: '#0c1712', opacity: 0.4 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
