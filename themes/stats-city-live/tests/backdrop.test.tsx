import type { On } from 'claude-code'
import { expect, test, type TestBody } from 'claude-code/testing'

import { drawCity } from '../hooks/city.js'
import { addSummary, DAYS, dayKey, daysBack, emptyTally, FileCounter, modelName, spanOf, statsOf } from '../hooks/tally.js'

const BACKDROP = {
  plugin: 'stats-city-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'stats-city-live', plugin: 'stats-city-live', glass: { blur: 0, tint: '#060b17', opacity: 0.33 } },
} as const
const sourceOf = (svg: unknown): string => String((svg as { props?: { source?: unknown } } | undefined)?.props?.source ?? '')

const TOO_OLD = 'Update Claude Code to see your stats here'
// What the app itself would answer.
const answerForApp = (on: On): void => {
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'theme' } }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.status', () => ({ value: undefined }) as never)
  on('ui.log', () => ({ value: undefined }) as never)
  on('clock.now', () => ({ value: NOW }) as never)
  on('clock.sleep', () => ({ value: undefined }) as never)
}
// The backdrop once it holds these words, or as it stands after a while without them.
const drawnWith = async ($: Parameters<TestBody>[0], surface: 'desktop' | 'mobile', words: string): Promise<string> => {
  let source = ''
  for (let i = 0; i < 40 && !source.includes(words); i++) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })
    source = sourceOf(await ui.find({ type: 'Svg' }))
    await ui.unmount()
  }

  return source
}

const NOW = new Date(2026, 11, 22, 15).getTime()
const at = (back: number, hour = 10): string => new Date(new Date(daysBack(NOW, back)).setHours(hour, 0, 0, 0)).toISOString()
const asked = (when: string, more = ''): string => `{"parentUuid":null,"type":"user","message":{"role":"user","content":"hello ${more}"},"uuid":"u","timestamp":"${when}"}\n`
const answered = (when: string, id: string, output: number, model = 'claude-opus-5-6'): string =>
  `{"parentUuid":"u","message":{"id":"${id}","model":"${model}","usage":{"input_tokens":10,"cache_creation_input_tokens":100,"cache_read_input_tokens":1000,"output_tokens":${output}}},"type":"assistant","uuid":"a","timestamp":"${when}"}\n`

test('a reply written as several lines counts its tokens once, however the file is cut', async () => {
  const text = asked(at(0)) + answered(at(0), 'one', 5) + answered(at(0), 'one', 50) + answered(at(0), 'two', 7) + '{"type":"summary"}\nnot json\n'
  for (const piece of [7, 100, 1e6]) {
    const tally = emptyTally()
    const counter = new FileCounter(tally, 's')
    for (let i = 0; i < text.length; i += piece) counter.add(text.slice(i, i + piece))

    expect(tally.days[dayKey(NOW)]).toEqual({ n: 4, t: 1110 * 2 + 50 + 7, m: { 'claude-opus-5-6': 77 } })
    expect(counter.unread).toBe(0)
  }
})

test('words in a chat that look like a record are not counted', async () => {
  const tally = emptyTally()
  new FileCounter(tally, 's').add(asked(at(0), '\\"type\\":\\"assistant\\",\\"usage\\":{\\"output_tokens\\":999}'))

  expect(tally.days[dayKey(NOW)]).toEqual({ n: 1, t: 0, m: {} })
})

test('a copied session counts its tokens once, and a half-written line waits', async () => {
  const tally = emptyTally()
  const seen = new Set<string>()
  new FileCounter(tally, 'first', seen).add(answered(at(1), 'one', 5))
  const copy = new FileCounter(tally, 'copy', seen)
  copy.add(answered(at(1), 'one', 5) + answered(at(0), 'two', 5) + '{"type":"assis')

  expect(tally.days[dayKey(daysBack(NOW, 1))]?.t).toBe(1115)
  expect(tally.days[dayKey(NOW)]?.t).toBe(1115)
  expect(copy.unread).toBe(14)

  // A copy that turns up after the first full count: only what is new since then.
  const later = emptyTally()
  new FileCounter(later, 'late', null, Date.parse(at(1, 23))).add(answered(at(1), 'one', 5) + answered(at(0), 'two', 5))
  expect(later.days[dayKey(daysBack(NOW, 1))]?.t).toBe(0)
  expect(later.days[dayKey(NOW)]?.t).toBe(1115)
})

test('the numbers read as they do in /stats', async () => {
  const tally = emptyTally()
  const counter = new FileCounter(tally, 'long')
  for (const back of [200, 5, 4, 3, 1]) counter.add(asked(at(back)) + answered(at(back), `r${back}`, 1))
  new FileCounter(tally, 'short').add(asked(at(3)))
  new FileCounter(tally, null).add(answered(at(3), 'agent', 9000, 'claude-haiku-5-5-20260901'))
  const stats = statsOf(tally, NOW)

  expect(stats.days.length).toBe(DAYS)
  expect([stats.max, stats.active, stats.sessions, stats.streak, stats.favorite]).toEqual([3, 4, 1, 1, 'Haiku 5.5'])
  expect(dayKey(stats.busiest ?? 0)).toBe(dayKey(daysBack(NOW, 3)))
  expect(spanOf(stats.longest).startsWith('199d')).toBe(true)
  expect([modelName('claude-3-5-sonnet-20241022'), modelName('claude-opus-5[1m]'), modelName('us.anthropic.claude-opus-4-1-20250805-v1:0')]).toEqual(['Sonnet 3.5', 'Opus 5', 'Opus 4.1'])
})

test('days whose files are gone come from the summary /stats keeps', async () => {
  const tally = emptyTally()
  new FileCounter(tally, 'kept').add(asked(at(2)) + answered(at(2), 'one', 40) + asked(at(0)))
  const date = (back: number): string => dayKey(daysBack(NOW, back))
  const summary = JSON.stringify({
    dailyActivity: [
      { date: date(60), messageCount: 500, sessionCount: 3, toolCallCount: 9 },
      { date: date(2), messageCount: 80, sessionCount: 2 },
      { date: date(1), messageCount: '7', sessionCount: null },
      { date: '__proto__', messageCount: 5 },
      null,
    ],
    dailyModelTokens: [{ date: date(60), tokensByModel: { 'claude-opus-5': 900, 'claude-haiku-5-5': 100, odd: 'x' } }, { date: date(2), tokensByModel: null }],
  })
  // Reading it again changes nothing.
  for (let i = 0; i < 2; i++) addSummary(tally, summary)
  for (const odd of ['', 'null', '[]', '{"dailyActivity":{}}', 'not json']) addSummary(tally, odd)
  const stats = statsOf(tally, NOW)

  expect([stats.max, stats.active, stats.sessions, stats.tokens]).toEqual([500, 3, 5, 1000 + 1150])
  expect(Object.keys(tally.days).length).toBe(3)
})

test('the picture stays within what the app takes, even with every day busy', async () => {
  const days = Array.from({ length: DAYS }, (_, i) => 1 + ((i * 7919) % 11_352))
  const svg = drawCity({ days, today: daysBack(NOW, 0), max: Math.max(...days), favorite: '<b>&"', sessions: 1234, active: DAYS, longest: 2e7, busiest: NOW, tokens: 5.6e10, streak: DAYS }, true)

  expect(svg.length < 80_000).toBe(true)
  expect(svg.includes('NaN') || svg.includes('undefined') || svg.includes('Infinity')).toBe(false)
  expect(svg.includes('&lt;b&gt;&amp;&quot;')).toBe(true)
})

test('it counts the history on this computer, shows it, and remembers it', async ($, on) => {
  const saved: Record<string, unknown> = {}
  const text = asked(at(2)) + answered(at(2), 'one', 40) + asked(at(0)) + answered(at(0), 'two', 2)
  const reads: string[] = []
  answerForApp(on)
  on('env.get', (_, e) => ({ value: e.name === 'HOME' ? '/home/me' : undefined }) as never)
  on('fs.exists', () => ({ value: true }) as never)
  on('store.get', (_, e) => ({ value: saved[e.key], version: 1 }) as never)
  on('store.set', (_, e) => {
    saved[e.key] = JSON.parse(JSON.stringify(e.value))

    return { value: { isSet: true, version: 1 } } as never
  })
  on('fs.list', (_, e) => {
    const file = (name: string) => ({ name, kind: 'file', size: text.length, mtimeMs: NOW, isLink: false })
    const folder = (name: string) => ({ name, kind: 'dir', size: 0, mtimeMs: 0, isLink: false })

    return { value: String(e.path).endsWith('projects') ? [folder('-work')] : [file('now.jsonl'), file('notes.txt')] } as never
  })
  on('fs.read', (_, e) => {
    if (String(e.path).endsWith('stats-cache.json')) return { deny: 'not there' } as never
    reads.push(String(e.path))

    return { value: text } as never
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  for (const surface of ['desktop', 'mobile'] as const) {
    const source = await drawnWith($, surface, 'messages today')
    // A Claude Code too old to count (see the last test) has nothing more to show here.
    if (source.includes(TOO_OLD)) return

    expect(source.includes('>Opus 5.6<')).toBe(true)
    expect(source.includes(`>2/${DAYS}<`)).toBe(true)
    expect(source.includes('>2.3K<')).toBe(true)
  }
  expect(reads.every(path => path.replaceAll('\\', '/').endsWith('/home/me/.claude/projects/-work/now.jsonl'))).toBe(true)
  expect((saved.tally as { files: Record<string, number> }).files).toEqual({ '/-work/now.jsonl': text.length })
  // What is kept is numbers, dates, model names, and file names: none of the words.
  expect(JSON.stringify(saved).includes('hello')).toBe(false)
})

test('with no history it says so, over an empty street', async ($, on) => {
  answerForApp(on)
  on('env.get', () => ({ value: '/nowhere' }) as never)
  on('fs.exists', () => ({ value: false }) as never)
  on('store.get', () => ({ value: undefined, version: 0 }) as never)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const source = await drawnWith($, 'desktop', 'No session history')
  expect(source.includes('No session history on this computer') || source.includes(TOO_OLD)).toBe(true)
})

test('a Claude Code that cannot count says so and reads nothing', async ($, on) => {
  let reads = 0
  answerForApp(on)
  on('env.get', () => ({ value: '/home/me' }) as never)
  on('fs.exists', () => ({ value: true }) as never)
  on('fs.read', () => {
    reads++

    return { value: '' } as never
  })
  on('store.get', () => ({ value: undefined }) as never)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  expect((await drawnWith($, 'desktop', TOO_OLD)).includes(TOO_OLD)).toBe(true)
  expect(reads).toBe(0)
})
