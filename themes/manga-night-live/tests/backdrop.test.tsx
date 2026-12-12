import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'manga-night-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'manga-night-live', plugin: 'manga-night-live', glass: { blur: 0, tint: '#07070a', opacity: 0.56 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
