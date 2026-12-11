import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'knit-sweater-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'knit-sweater-live', plugin: 'knit-sweater-live', glass: { blur: 0, tint: '#0a0810', opacity: 0.5 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
