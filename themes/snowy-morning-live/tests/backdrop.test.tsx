import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'snowy-morning-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'snowy-morning-live', plugin: 'snowy-morning-live', glass: { blur: 0, tint: '#f3f7fc', opacity: 0.34 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
