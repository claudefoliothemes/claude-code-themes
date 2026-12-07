import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'christmas-chalkboard-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'christmas-chalkboard-live', plugin: 'christmas-chalkboard-live', glass: { blur: 0, tint: '#0c0d0f', opacity: 0.4 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
