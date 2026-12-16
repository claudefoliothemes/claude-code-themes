import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'retro-pipes-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'retro-pipes-live', plugin: 'retro-pipes-live', glass: { blur: 0, tint: '#05060e', opacity: 0.46 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
