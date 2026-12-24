import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'pocket-quest-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'pocket-quest-live', plugin: 'pocket-quest-live', glass: { blur: 0, tint: '#08140d', opacity: 0.42 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
