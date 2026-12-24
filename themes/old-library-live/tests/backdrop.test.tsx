import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'old-library-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'old-library-live', plugin: 'old-library-live', glass: { blur: 0, tint: '#0a0604', opacity: 0.28 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
