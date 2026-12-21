import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'liquid-chrome-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'liquid-chrome-live', plugin: 'liquid-chrome-live', glass: { blur: 0, tint: '#07080c', opacity: 0.45 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
