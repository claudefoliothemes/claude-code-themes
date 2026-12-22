// Counts how much Claude Code was used each day, the way /stats does, from the session files it
// keeps in ~/.claude/projects. It takes dates, message and token counts, and model names from each
// line and drops the rest: no words from a chat are kept, shown, or sent anywhere.

import type { Stats } from '../types'

// How many days /stats looks back, today included.
export const DAYS = 183
// Days older than this are dropped from the saved count.
const KEEP_DAYS = 400

// One day: messages, tokens (in, out, and cache, as /stats adds them), each model's in + out, and
// how many sessions began that day whose files are gone.
export type Day = { n: number; t: number; m: Record<string, number>; s?: number }
export type Tally = {
  v: 1
  // When the last full look at the files began, in milliseconds. 0 before the first one is done.
  at: number
  days: Record<string, Day>
  // Each session's first and last message, in seconds.
  sessions: Record<string, [number, number]>
  // How many bytes of each file are already counted.
  files: Record<string, number>
}
export const emptyTally = (): Tally => ({ v: 1, at: 0, days: {}, sessions: {}, files: {} })

const two = (n: number): string => String(n).padStart(2, '0')
// The day on this computer's calendar, as 2026-12-22.
export const dayKey = (ms: number): string => {
  const d = new Date(ms)

  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}
// Noon, `back` days before the day `ms` falls on. Noon keeps clock changes from skipping a day.
export const daysBack = (ms: number, back: number): number => {
  const d = new Date(ms)

  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back, 12).getTime()
}

type Line = {
  type?: unknown
  timestamp?: unknown
  message?: { id?: unknown; model?: unknown; usage?: Record<string, unknown> }
}
const count = (value: unknown): number => (typeof value === 'number' && value > 0 ? value : 0)

// Counts one file, piece by piece. A session's own file counts messages; a subagent's file counts
// tokens alone. A resumed or forked session can start as a copy of the one before. Like /stats, that
// counts its messages again but its tokens once: `seen` is shared by files that begin with the same
// message, and `after` skips tokens from before a time, for a file that turned up after the first
// full count, since whatever it holds from before then was counted in the file it was copied from.
export class FileCounter {
  private rest = ''
  // Claude Code writes a reply as several lines that repeat its usage, so the last one counts.
  private readonly replies = new Map<string, number[]>()

  private readonly tally: Tally
  private readonly session: string | null
  private readonly seen: Set<string> | null
  private readonly after: number

  constructor(tally: Tally, session: string | null, seen: Set<string> | null = null, after = 0) {
    this.tally = tally
    this.session = session
    this.seen = seen
    this.after = after
  }

  add(text: string): void {
    const all = this.rest + text
    let from = 0
    for (let end = all.indexOf('\n'); end !== -1; end = all.indexOf('\n', from)) {
      this.line(all.slice(from, end))
      from = end + 1
    }
    this.rest = all.slice(from)
  }

  // Bytes at the end that aren't a whole line yet, to read again next time.
  get unread(): number {
    return new TextEncoder().encode(this.rest).length
  }

  private line(text: string): void {
    const isReply = text.includes('"type":"assistant"')
    if (!isReply && !(this.session !== null && text.includes('"type":"user"'))) return

    let line: Line
    try {
      line = JSON.parse(text) as Line
    } catch {
      return
    }
    if ((line.type !== 'assistant' && line.type !== 'user') || typeof line.timestamp !== 'string') return
    const ms = Date.parse(line.timestamp)
    if (Number.isNaN(ms)) return

    const day = (this.tally.days[dayKey(ms)] ??= { n: 0, t: 0, m: {} })
    if (this.session !== null) {
      const at = Math.floor(ms / 1000)
      const span = this.tally.sessions[this.session]
      if (span === undefined) this.tally.sessions[this.session] = [at, at]
      else {
        span[0] = Math.min(span[0], at)
        span[1] = Math.max(span[1], at)
      }
      day.n += 1
    }
    const { id, model, usage } = line.message ?? {}
    if (line.type !== 'assistant' || usage === undefined || usage === null || typeof id !== 'string') return

    const spoken = count(usage.input_tokens) + count(usage.output_tokens)
    const all = spoken + count(usage.cache_read_input_tokens) + count(usage.cache_creation_input_tokens)
    const before = this.replies.get(id)
    if (before === undefined && (ms <= this.after || !this.isNew(id))) return
    this.replies.set(id, [spoken, all])
    day.t += all - (before?.[1] ?? 0)
    if (typeof model === 'string' && !model.startsWith('<')) day.m[model] = (day.m[model] ?? 0) + spoken - (before?.[0] ?? 0)
  }

  private isNew(id: string): boolean {
    if (this.seen === null) return true
    if (this.seen.has(id)) return false
    this.seen.add(id)

    return true
  }
}

// Claude Code deletes session files after a while (30 days unless the person changed it), and /stats
// keeps a summary of the days it has counted. This takes the days that summary knows more about: its
// messages, tokens, and sessions a day. Anything in it that isn't as expected is left out.
export const addSummary = (tally: Tally, text: string): void => {
  let summary: { dailyActivity?: unknown; dailyModelTokens?: unknown }
  try {
    summary = JSON.parse(text) ?? {}
  } catch {
    return
  }
  const rows = (value: unknown): Record<string, unknown>[] =>
    (Array.isArray(value) ? value : []).filter(row => row !== null && typeof row === 'object' && /^\d{4}-\d\d-\d\d$/.test(String(row.date)))
  const began: Record<string, number> = {}
  for (const [first] of Object.values(tally.sessions)) began[dayKey(first * 1000)] = (began[dayKey(first * 1000)] ?? 0) + 1

  for (const row of rows(summary.dailyActivity)) {
    const date = String(row.date)
    if (count(row.messageCount) === 0) continue
    const day = (tally.days[date] ??= { n: 0, t: 0, m: {} })
    day.n = Math.max(day.n, count(row.messageCount))
    const gone = count(row.sessionCount) - (began[date] ?? 0)
    if (gone > 0) day.s = gone
  }
  for (const row of rows(summary.dailyModelTokens)) {
    const day = tally.days[String(row.date)]
    const models = row.tokensByModel
    if (day === undefined || models === null || typeof models !== 'object') continue
    day.t = Math.max(day.t, Object.values(models as Record<string, unknown>).reduce<number>((sum, n) => sum + count(n), 0))
  }
}

// Drops days, sessions, and files that no longer matter, so the saved count stays small.
export const prune = (tally: Tally, now: number, isThere: (file: string) => boolean): void => {
  const oldest = daysBack(now, KEEP_DAYS)
  for (const day of Object.keys(tally.days)) if (day < dayKey(oldest)) delete tally.days[day]
  for (const [id, [, last]] of Object.entries(tally.sessions)) if (last * 1000 < oldest) delete tally.sessions[id]
  for (const file of Object.keys(tally.files)) if (!isThere(file)) delete tally.files[file]
}

export const statsOf = (tally: Tally, now: number): Stats => {
  const days: number[] = []
  const models: Record<string, number> = {}
  let tokens = 0
  let gone = 0
  for (let back = DAYS - 1; back >= 0; back--) {
    const day = tally.days[dayKey(daysBack(now, back))]
    days.push(day?.n ?? 0)
    tokens += day?.t ?? 0
    gone += day?.s ?? 0
    for (const [model, n] of Object.entries(day?.m ?? {})) models[model] = (models[model] ?? 0) + n
  }
  const start = new Date(daysBack(now, DAYS - 1)).setHours(0, 0, 0, 0) / 1000
  const spans = Object.values(tally.sessions)
  const max = Math.max(...days)
  // A day that has only just begun doesn't break a streak.
  let end = days.length - 1
  if (days[end] === 0) end--
  let streak = 0
  while (end - streak >= 0 && days[end - streak]! > 0) streak++

  return {
    days,
    today: daysBack(now, 0),
    max,
    favorite: modelName(Object.entries(models).sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''),
    sessions: gone + spans.filter(([first]) => first >= start).length,
    active: days.filter(n => n > 0).length,
    longest: spans.reduce((most, [first, last]) => (last >= start ? Math.max(most, last - first) : most), 0),
    busiest: max > 0 ? daysBack(now, DAYS - 1 - days.indexOf(max)) : null,
    tokens,
    streak,
  }
}

// claude-opus-5-5 as Opus 5.5, claude-3-5-sonnet-20241022 as Sonnet 3.5.
export const modelName = (id: string): string => {
  const parts = id.replace(/^.*claude-/, '').replace(/\[.*$/, '').replace(/[-@]\d{8}.*$/, '').split('-')
  const name = parts.find(part => /^[a-z]+$/.test(part))
  const version = parts.filter(part => /^\d{1,2}$/.test(part)).join('.')
  if (!id.includes('claude-') || name === undefined) return id.length > 18 ? `${id.slice(0, 17)}…` : id

  return `${name[0]!.toUpperCase()}${name.slice(1)} ${version}`.trim()
}

export const bigNumber = (n: number): string => {
  for (const [size, unit] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const) {
    if (n >= size) return `${(n / size).toFixed(1)}${unit}`
  }

  return String(n)
}
export const withCommas = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, ',')
export const spanOf = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60), hours = Math.floor(minutes / 60), days = Math.floor(hours / 24)
  if (days > 0) return `${days}d ${hours % 24}h`

  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}
