import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'pencil-sketch-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'pencil-sketch-live', plugin: 'pencil-sketch-live', glass: { blur: 0, tint: '#f1ecde', opacity: 0.55 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
