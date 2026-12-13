import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'bauhaus-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'bauhaus-live', plugin: 'bauhaus-live', glass: { blur: 0, tint: '#0b0b0e', opacity: 0.6 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
