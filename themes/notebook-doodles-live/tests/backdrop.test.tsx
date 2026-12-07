import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'notebook-doodles-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'notebook-doodles-live', plugin: 'notebook-doodles-live', glass: { blur: 0, tint: '#f6f5ef', opacity: 0.38 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
