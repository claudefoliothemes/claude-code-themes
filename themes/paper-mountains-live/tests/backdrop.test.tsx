import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'paper-mountains-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'paper-mountains-live', plugin: 'paper-mountains-live', glass: { blur: 0, tint: '#fbf3e6', opacity: 0.34 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
