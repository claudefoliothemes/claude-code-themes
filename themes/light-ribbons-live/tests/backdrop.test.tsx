import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'light-ribbons-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'light-ribbons-live', plugin: 'light-ribbons-live', glass: { blur: 0, tint: '#040409', opacity: 0.48 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
