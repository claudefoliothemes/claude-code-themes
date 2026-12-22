// Reads plan limits out of what Claude Code and the account's usage page say, into one shape.
import type { Limit, Reading } from '../types'

type Json = Record<string, unknown>
const isJson = (value: unknown): value is Json => value !== null && typeof value === 'object' && !Array.isArray(value)
const percent = (value: unknown): number | null => (typeof value === 'number' && value >= 0 ? Math.min(100, value) : null)
const time = (value: unknown): number | null => {
  const ms = typeof value === 'string' ? Date.parse(value) : NaN

  return Number.isNaN(ms) ? null : ms
}

const ORDER: readonly Limit['id'][] = ['five_hour', 'seven_day', 'fable', 'spend_limit']
const inOrder = (limits: Limit[]): Limit[] => [...limits].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))

// What $.session.usage() and session.measure carry: the 5-hour and the weekly limit, or a company
// gateway's spend limit. Empty until Claude has answered once.
export const fromApp = (windows: readonly { kind: string; percentUsed: number; resetsAt?: string }[]): Limit[] =>
  windows.flatMap(({ kind, percentUsed, resetsAt }) => {
    const id = ORDER.find(known => known === kind && known !== 'fable')
    const used = percent(percentUsed)

    return id === undefined || used === null ? [] : [{ id, used, resetsAt: time(resetsAt) }]
  })

// What the account's usage page says: every limit it lists, and the saved resets. Nobody has promised
// the shape of this answer, so whatever isn't as expected is left out.
const KINDS = new Map<unknown, Limit['id']>([['session', 'five_hour'], ['weekly_all', 'seven_day']])
export const fromAccount = (answer: unknown): { limits: Limit[]; resets: number | null } => {
  if (!isJson(answer)) return { limits: [], resets: null }
  const limits: Limit[] = []
  for (const row of (Array.isArray(answer.limits) ? answer.limits : []).filter(isJson)) {
    const id = row.kind === 'weekly_scoped' && /"fable/i.test(JSON.stringify(row.scope ?? '')) ? 'fable' : KINDS.get(row.kind)
    const used = percent(row.percent)
    if (id !== undefined && used !== null && !limits.some(known => known.id === id)) limits.push({ id, used, resetsAt: time(row.resets_at) })
  }

  return { limits: inOrder(limits), resets: isJson(answer.cedar_ember) ? savedResets(answer.cedar_ember) : null }
}
// The saved resets come as a list of grants, empty for an account that has none. One that doesn't
// say how many it still holds counts as one.
const savedResets = ({ grants }: Json): number | null => {
  if (!Array.isArray(grants)) return null

  return grants.filter(isJson).reduce((sum, { resets_left: left }) => sum + (typeof left === 'number' && Number.isInteger(left) && left >= 0 ? left : 1), 0)
}

// Puts news over what was known. A limit the news doesn't mention keeps its last number. Claude Code
// rounds down and the usage page rounds up, so a step of one back within the same stretch is only
// rounding, and the higher number stays: the one the usage page shows.
export const withNews = (known: Reading, news: readonly Limit[], at: number, resets: number | null = known.resets): Reading => {
  const fresh = news.map(limit => {
    const old = known.limits.find(({ id }) => id === limit.id)
    const isSameStretch = old !== undefined && Math.abs((old.resetsAt ?? 0) - (limit.resetsAt ?? 0)) < 300_000

    return isSameStretch && old.used > limit.used && old.used - limit.used <= 1 ? { ...limit, used: old.used } : limit
  })

  return { at, resets, limits: inOrder([...known.limits.filter(old => !news.some(({ id }) => id === old.id)), ...fresh]) }
}

// A limit whose time has come is full again, whatever was heard before.
export const asOf = (reading: Reading, now: number): Reading => ({
  ...reading,
  limits: reading.limits.map(limit => (limit.resetsAt !== null && limit.resetsAt <= now ? { ...limit, used: 0, resetsAt: null } : limit)),
})

// When a limit starts over, as short as it can be said: 3:45 PM, Thu 9 AM, or Dec 29.
export const resetTime = (at: number, now: number): string => {
  const date = new Date(at)
  const hours = (at - now) / 3_600_000
  if (hours > 6.5 * 24) return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const minutes = date.getMinutes()
  const clock = `${date.getHours() % 12 || 12}${minutes === 0 ? '' : `:${String(minutes).padStart(2, '0')}`} ${date.getHours() < 12 ? 'AM' : 'PM'}`

  return date.toDateString() === new Date(now).toDateString() ? clock : `${date.toLocaleDateString('en-US', { weekday: 'short' })} ${clock}`
}
