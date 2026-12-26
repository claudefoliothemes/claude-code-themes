import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'voxel-island-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'voxel-island-live', plugin: 'voxel-island-live', glass: { blur: 0, tint: '#07061a', opacity: 0.28 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
