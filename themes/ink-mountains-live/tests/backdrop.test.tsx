import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'ink-mountains-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'ink-mountains-live', plugin: 'ink-mountains-live', glass: { blur: 0, tint: '#f3eedd', opacity: 0.3 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
