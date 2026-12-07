import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'ninja-village-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'ninja-village-live', plugin: 'ninja-village-live', glass: { blur: 0, tint: '#140f1c', opacity: 0.42 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
