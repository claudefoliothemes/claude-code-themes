import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'koi-pond-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'koi-pond-live', plugin: 'koi-pond-live', glass: { blur: 0, tint: '#04100f', opacity: 0.4 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
