import type { On } from 'claude-code'
import { expect, test, type TestBody } from 'claude-code/testing'

import type { Limit } from '../types'
import { drawCells } from '../hooks/cells.js'
import { asOf, fromAccount, fromApp, resetTime, withNews } from '../hooks/limits.js'

const BACKDROP = {
  plugin: 'power-cells-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'power-cells-live', plugin: 'power-cells-live', glass: { blur: 0, tint: '#060912', opacity: 0.28 } },
} as const
const sourceOf = (svg: unknown): string => String((svg as { props?: { source?: unknown } } | undefined)?.props?.source ?? '')

const NOW = new Date(2026, 11, 22, 13, 20).getTime()
const inHours = (hours: number): string => new Date(NOW + hours * 3_600_000).toISOString()
const limit = (id: Limit['id'], used: number, hours: number | null = 2): Limit => ({ id, used, resetsAt: hours === null ? null : NOW + hours * 3_600_000 })

test('the app\'s own numbers give the 5-hour and weekly cells', async () => {
  const limits = fromApp([
    { kind: 'seven_day', percentUsed: 58.4, resetsAt: inHours(40) },
    { kind: 'five_hour', percentUsed: 36 },
    { kind: 'something_new', percentUsed: 5 },
    { kind: 'fable', percentUsed: 5 },
  ])

  expect(limits.map(({ id }) => id)).toEqual(['seven_day', 'five_hour'])
  expect(withNews({ at: 0, limits: [], resets: 2 }, limits, NOW)).toEqual({ at: NOW, resets: 2, limits: [limit('five_hour', 36, null), limit('seven_day', 58.4, 40)] })
})

// The account's answer as it came on 2026-12-22, with other numbers in it.
const answerOf = (grants: unknown): Record<string, unknown> => ({
  five_hour: null,
  seven_day: { utilization: 60, resets_at: inHours(40) },
  cedar_ember: { eligible: false, ineligible_reason: 'none', grants, next_grant_id: null, event_props: null },
  limits: [
    { kind: 'weekly_all', group: 'weekly', percent: 60, severity: 'normal', resets_at: inHours(40), scope: null },
    { kind: 'weekly_scoped', group: 'weekly', percent: 5, resets_at: inHours(40), scope: { model: { id: null, display_name: 'Sonnet' }, surface: null } },
    { kind: 'weekly_scoped', group: 'weekly', percent: 22, resets_at: inHours(40), scope: { model: { id: null, display_name: 'Fable' }, surface: null } },
  ],
})

test('the account adds Fable and the saved resets', async () => {
  expect(fromAccount(answerOf([]))).toEqual({ limits: [limit('seven_day', 60, 40), limit('fable', 22, 40)], resets: 0 })
  expect(fromAccount(answerOf([{ resets_left: 2 }, { resets_left: 0 }, { id: 'x' }])).resets).toBe(3)
  expect(fromAccount({ limits: [{ kind: 'session', percent: 7, resets_at: null }] })).toEqual({ limits: [limit('five_hour', 7, null)], resets: null })
})

test('an answer that is not as expected adds nothing', async () => {
  const odd: unknown[] = [null, 'text', [], {}, { limits: 5 }, { limits: [null, { kind: 'weekly_scoped' }, { kind: 'weekly_all', percent: '60' }, { kind: 'constructor', percent: 5 }] }, { cedar_ember: { grants: 'two' } }]
  for (const answer of odd) expect(fromAccount(answer)).toEqual({ limits: [], resets: null })
})

test('rounding never moves a cell back, and a real reset does', async () => {
  const known = { at: 0, resets: 1, limits: [limit('seven_day', 60, 40)] }

  expect(withNews(known, [limit('seven_day', 59, 40)], NOW).limits[0]?.used).toBe(60)
  expect(withNews(known, [limit('seven_day', 61, 40)], NOW).limits[0]?.used).toBe(61)
  expect(withNews(known, [limit('seven_day', 0, 40)], NOW).limits[0]?.used).toBe(0)
  expect(withNews(known, [limit('seven_day', 59, 160)], NOW).limits[0]?.used).toBe(59)
})

test('a limit fills up again when its time comes', async () => {
  const known = { at: NOW, resets: 1, limits: [limit('five_hour', 90, -1), limit('seven_day', 50, 9)] }

  expect(asOf(known, NOW).limits).toEqual([limit('five_hour', 0, null), limit('seven_day', 50, 9)])
})

test('reset times are short', async () => {
  const at = (day: number, hour: number, minute = 0): number => new Date(2026, 11, day, hour, minute).getTime()

  expect([at(22, 15, 45), at(22, 17), at(23, 0), at(24, 9, 5), at(29, 12)].map(time => resetTime(time, NOW))).toEqual(['3:45 PM', '5 PM', 'Wed 12 AM', 'Thu 9:05 AM', 'Dec 29'])
})

test('the picture is whole at every level', async () => {
  for (const used of [0, 1, 49.5, 86, 99.6, 100]) {
    const svg = drawCells({ at: NOW, resets: 7, limits: [limit('five_hour', used), limit('seven_day', used), limit('fable', used, null)] }, NOW)

    expect(svg.includes(`>${Math.round(100 - used)}%<`)).toBe(true)
    expect(/NaN|undefined|Infinity|height="-/.test(svg)).toBe(false)
    expect(svg.length < 40_000).toBe(true)
  }
})

// What the app itself would answer.
const answerForApp = (on: On, saved: Record<string, unknown>, account: () => unknown): void => {
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'theme' } }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.status', () => ({ value: undefined }) as never)
  on('ui.log', () => ({ value: undefined }) as never)
  on('clock.now', () => ({ value: NOW }) as never)
  on('store.get', (_, e) => ({ value: saved[e.key] }) as never)
  on('store.set', (_, e) => {
    saved[e.key] = JSON.parse(JSON.stringify(e.value))

    return { value: undefined } as never
  })
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1 }, rateLimits: [{ kind: 'five_hour', percentUsed: 36, resetsAt: inHours(2) }] } }) as never)
  on('session.authorize', () => ({ value: { handle: 'h', kind: 'bearer' } }) as never)
  on('http.fetch', () => ({ value: account() }) as never)
}
const drawnWith = async ($: Parameters<TestBody>[0], words: string): Promise<string> => {
  let source = ''
  for (let i = 0; i < 40 && !source.includes(words); i++) {
    const ui = await $.ui.mount({ ...BACKDROP, surface: i % 2 === 0 ? 'desktop' : 'mobile' })
    source = sourceOf(await ui.find({ type: 'Svg' }))
    await ui.unmount()
  }

  return source
}

test('a session shows all of it, and asks the account once', async ($, on) => {
  const saved: Record<string, unknown> = {}
  let asked = 0
  answerForApp(on, saved, () => {
    asked++

    return { ok: true, status: 200, headers: {}, text: JSON.stringify(answerOf([{ resets_left: 1 }])) }
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const source = await drawnWith($, 'Fable')

  expect([source.includes('>64%<'), source.includes('>78%<'), source.includes('>1 reset left<')]).toEqual([true, true, true])
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await drawnWith($, 'never there')
  expect(asked).toBe(1)
})

test('without the account the other cells still show', async ($, on) => {
  answerForApp(on, {}, () => ({ ok: false, status: 429, headers: {}, text: 'no' }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const source = await drawnWith($, '5-hour')

  expect([source.includes('>64%<'), source.includes('Fable'), source.includes('left</text><text class="n"')]).toEqual([true, false, false])
})
