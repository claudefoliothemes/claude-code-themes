import { expect, test } from 'claude-code/testing'

const ROW = {
  plugin: 'system-monitor',
  component: 'AbovePrompt',
  requestId: 'above-prompt',
  surface: 'desktop',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 4, bodyColumns: 80, scroll: { offset: 0, bodyRows: 4 }, view: {} },
} as const

test('the row shows the readings the system gives', async ($, on) => {
  // Each hook here stands for the engine: the theme, the session, and the reader's output.
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'theme' } }))
  on('session.cwd', () => ({ value: '/home/someone/project' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.spawn', async function* () {
    yield { stream: 'stdout' as const, text: 'S|23|3600|54|16384|32768|12, 48, 2048, 8192\n' }

    return { value: { code: 0, signal: null } }
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount(ROW)
  const words = (await ui.findAll({ type: 'Text' })).map(node => node.text).join('')

  expect(words.includes('23%')).toBe(true)
  expect(words.includes('3.6 GHz')).toBe(true)
  expect(words.includes('54°C')).toBe(true)
  expect(words.includes('50%')).toBe(true)
  expect(words.includes('16.0 of 32.0 GB')).toBe(true)
  expect(words.includes('GPU')).toBe(true)
  expect(words.includes('48°C')).toBe(true)
  await ui.unmount()
})

test('a reading the system cannot give is left out, not guessed', async ($, on) => {
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'theme' } }))
  on('session.cwd', () => ({ value: 'C:\\Users\\someone\\project' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.spawn', async function* () {
    yield { stream: 'stdout' as const, text: 'S|40|||8192|16384|\n' }

    return { value: { code: 0, signal: null } }
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount(ROW)
  const words = (await ui.findAll({ type: 'Text' })).map(node => node.text).join('')

  expect(words.includes('40%')).toBe(true)
  expect(words.includes('GHz')).toBe(false)
  expect(words.includes('°C')).toBe(false)
  expect(words.includes('GPU')).toBe(false)
  await ui.unmount()
})
