import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import type { Reading } from '../types'
import { drawCells } from './cells.ts'
import { asOf, fromAccount, fromApp, withNews } from './limits.ts'
import { makeColors } from './make-colors.js'

const SCENE_NAME = 'power-cells-live'

__PALETTE__

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: __GLASS__ },
}
__SOUND__
const NOTHING: Reading = { at: 0, limits: [], resets: null }
const reading = atom({ plugin: 'power-cells-live', key: 'reading' } as const, NOTHING, { shape: 'reading-1' })
const WAITING = 'Your limits show here after a reply'

// The account's own usage numbers, the ones Claude's usage screen shows. Claude Code sends the
// request and signs it: this module gets the answer, never the sign-in.
const USAGE_URL = 'https://api.anthropic.com/api/oauth/usage?cedar_ember=1&skip_spend=1'
// It is asked for at most this often, by one session for all of them.
const ASK_MS = 10 * 60_000
// A new picture makes the backdrop load again, so small changes wait this long for each other.
const REDRAW_MS = 60_000

// The theme stands for the session; re-send it when a client attaches so one that joined late gets it.
async function applyLook($: EngineInterface): Promise<void> {
__SET__
  $.ui.status(set.isDrawn ? undefined : set.reason)
}

const isReading = (value: unknown): value is Reading => value !== null && typeof value === 'object' && Array.isArray((value as Reading).limits)
// What the picture says, to tell whether a new one is worth drawing.
const said = ({ limits, resets }: Reading): string => JSON.stringify([limits.map(({ id, used, resetsAt }) => [id, Math.round(used), Math.round((resetsAt ?? 0) / 60_000)]), resets])

let drawnAt = 0
async function show($: EngineInterface, next: Reading): Promise<void> {
  const now = await $.clock.now()
  const old = await read($, reading)
  if (said(old) === said(next)) return
  // A limit that fills up, runs low, or shows for the first time is drawn at once.
  const isBig = old.limits.length !== next.limits.length || next.limits.some(limit => Math.abs(limit.used - (old.limits.find(({ id }) => id === limit.id)?.used ?? 0)) >= 5)
  if (!isBig && now - drawnAt < REDRAW_MS) return
  drawnAt = now
  await update($, reading, () => next)
}

// What only the account knows: the weekly Fable limit and the saved resets. Any trouble leaves them
// as they were: the 5-hour and weekly cells never depend on this.
async function askAccount($: EngineInterface): Promise<ReturnType<typeof fromAccount> | undefined> {
  const now = await $.clock.now()
  const asked = await $.store.get('asked')
  if (typeof asked === 'number' && now - asked < ASK_MS) return undefined
  await $.store.set('asked', now)
  const signed = await $.session.authorize()
  if (signed === null || signed.kind !== 'bearer') return undefined
  const answer = await $.http.fetch(USAGE_URL, { auth: signed.handle, headers: { 'anthropic-beta': 'oauth-2025-04-20' }, timeoutMs: 10_000 })

  return answer.ok ? fromAccount(JSON.parse(answer.text)) : undefined
}

let isBusy = false
// Brings the picture up to date: what was saved, then what Claude Code knows, then the account.
async function refresh($: EngineInterface): Promise<void> {
  if (isBusy) return
  isBusy = true
  try {
    const now = await $.clock.now()
    const saved = await $.store.get('reading')
    let next = withNews(isReading(saved) ? saved : NOTHING, fromApp((await $.session.usage()).rateLimits), now)
    await show($, asOf(next, now))

    const account = await askAccount($).catch(() => undefined)
    if (account !== undefined) next = withNews(next, account.limits, now, account.resets ?? next.resets)
    if (next.limits.length > 0) await $.store.set('reading', next)
    await show($, asOf(next, now))
  } catch (error) {
    $.ui.log(String(error))
  } finally {
    isBusy = false
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await applyLook($)
    const started = await next(e)

    // Not awaited: the account can take a moment to answer.
    void refresh($)

    return started
  })

  on('session.attach', async ($, e, next) => {
    const result = await next(e)

    await applyLook($)

    return result
  })

  // After each reply, and whenever a limit moves a whole point.
  on('session.measure', async ($, e, next) => {
    const result = await next(e)

    void refresh($)

    return result
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.props.plugin !== $.plugin.name || e.props.scene !== SCENE_NAME) {
      return next(e)
    }
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    const now = await $.clock.now()
    const known = await read($, reading)

    return <Svg source={drawCells(known, now, known.limits.length === 0 ? WAITING : '')} alt="__ALT__" />
  })
}
