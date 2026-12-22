import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import type { Shown } from '../types'
import { drawCity, drawEmpty } from './city.ts'
import { makeColors } from './make-colors.js'
import { addSummary, DAYS, emptyTally, FileCounter, prune, statsOf, type Tally } from './tally.ts'

const SCENE_NAME = 'stats-city-live'

__PALETTE__

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: __GLASS__ },
}
__SOUND__
const COUNTING = 'Counting your history'
const NO_HISTORY = 'No session history on this computer'
const TOO_OLD = 'Update Claude Code to see your stats here'
const shown = atom({ plugin: 'stats-city-live', key: 'shown' } as const, { stats: null, line: COUNTING, isRising: false }, { shape: 'shown-1' })

// Files are read in pieces, with a short rest after every stretch of work, so that a long history
// never holds up the app.
const PIECE = 4_000_000
const WORK_MS = 120
const REST_MS = 10
// How much of a file is read to see which message it begins with.
const HEAD = 65_536
// The numbers are looked at again after a reply, but not more often than this: each new picture
// makes the backdrop load again.
const RECOUNT_MS = 3 * 60_000
// One session counts at a time. A session that stopped halfway loses its turn after this long.
const TURN_MS = 60_000

type File = { path: string; key: string; size: number; mtimeMs: number; session: string | null }

// Every session file: a session's own, and those of the subagents it started, in a folder beside it.
async function filesIn($: EngineInterface, folder: string, below = ''): Promise<File[]> {
  const files: File[] = []
  for (const entry of await $.fs.list(`${folder}${below}`).catch(() => [])) {
    const key = `${below}/${entry.name}`
    if (entry.kind === 'dir' && key.split('/').length < 7) files.push(...(await filesIn($, folder, key)))
    if (entry.kind !== 'file' || !entry.name.endsWith('.jsonl')) continue
    files.push({ path: `${folder}${key}`, key, size: entry.size, mtimeMs: entry.mtimeMs, session: key.includes('/subagents/') ? null : entry.name.slice(0, -6) })
  }

  return files
}

async function countFile($: EngineInterface, file: File, tally: Tally, seen: Set<string> | null, after: number, pace: () => Promise<void>): Promise<void> {
  const counter = new FileCounter(tally, file.session, seen, after)
  for (let at = tally.files[file.key] ?? 0; at < file.size; at += PIECE) {
    counter.add(await $.fs.read(file.path, { offset: at, length: Math.min(PIECE, file.size - at) }))
    await pace()
  }
  tally.files[file.key] = file.size - counter.unread
}

// Brings the saved count up to date and returns it. The first time it reads the last 183 days of
// history; after that, only what was added since. Undefined while another session is counting.
// `home` is the folder Claude Code keeps its own files in.
async function count($: EngineInterface, home: string): Promise<Tally | undefined> {
  const start = await $.clock.now()
  const turn = await $.store.get('turn', { isVersioned: true })
  if (typeof turn.value === 'number' && start - turn.value < TURN_MS) return undefined
  let { isSet, version } = await $.store.set('turn', start, { ifVersion: turn.version })
  if (!isSet) return undefined
  let keptAt = start
  let restedAt = start
  // Rests when it is time to, and tells other sessions that this one is still counting.
  const pace = async (): Promise<void> => {
    const now = await $.clock.now()
    if (now - restedAt < WORK_MS) return
    await $.clock.sleep(REST_MS)
    restedAt = now + REST_MS
    if (now - keptAt < TURN_MS / 4) return
    keptAt = now
    ;({ isSet, version } = await $.store.set('turn', now, { ifVersion: version }))
    if (!isSet) throw new Error('another session took over the count')
  }

  try {
    const saved = (await $.store.get('tally')) as Tally | undefined
    const tally = saved?.v === 1 ? saved : emptyTally()
    const isFirst = tally.at === 0
    const files = await filesIn($, `${home}/projects`)
    const oldest = start - (DAYS + 1) * 86_400_000
    const waiting: File[] = []
    for (const file of files) {
      const done = tally.files[file.key]
      // A file that got shorter was written anew: its messages were counted already.
      if (file.mtimeMs < oldest || (done !== undefined && file.size < done)) tally.files[file.key] = file.size
      else if (file.size > (done ?? 0)) waiting.push(file)
    }

    if (isFirst) {
      // Copies of one conversation begin with the same moment. They are counted together, so that
      // what they share counts once.
      const alike = new Map<string, File[]>()
      for (const file of waiting) {
        const head = await $.fs.read(file.path, { length: HEAD })
        const first = /"timestamp":"([^"]+)"/.exec(head)?.[1] ?? file.key
        alike.set(first, [...(alike.get(first) ?? []), file])
        await pace()
      }
      for (const group of alike.values()) {
        const seen = group.length > 1 ? new Set<string>() : null
        for (const file of group) await countFile($, file, tally, seen, 0, pace)
      }
    } else {
      for (const file of waiting) await countFile($, file, tally, null, file.key in tally.files ? 0 : tally.at, pace)
    }

    addSummary(tally, await $.fs.read(`${home}/stats-cache.json`).catch(() => ''))
    tally.at = start
    const there = new Set(files.map(file => file.key))
    prune(tally, start, key => there.has(key))
    await $.store.set('tally', tally)

    return tally
  } finally {
    if (isSet) await $.store.set('turn', 0, { ifVersion: version })
  }
}

// The theme stands for the session; re-send it when a client attaches so one that joined late gets it.
async function applyLook($: EngineInterface): Promise<void> {
__SET__
  $.ui.status(set.isDrawn ? undefined : set.reason)
}

// The folder Claude Code keeps its own files in, with the session files under projects.
async function claudeFolder($: EngineInterface): Promise<string | undefined> {
  const own = await $.env.get('CLAUDE_CONFIG_DIR')
  if (own) return own
  const home = (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME'))

  return home ? `${home}/.claude` : undefined
}

// Counting needs files read in parts and a store with versions, which came to Claude Code together.
// An older one ignores what it doesn't know and would count the same lines over and over.
async function canCount($: EngineInterface): Promise<boolean> {
  const turn: unknown = await $.store.get('turn', { isVersioned: true }).catch(() => undefined)

  return typeof turn === 'object' && turn !== null && 'version' in turn
}

async function show($: EngineInterface, next: Shown): Promise<void> {
  const now = await read($, shown)
  if (JSON.stringify([now.stats, now.line]) !== JSON.stringify([next.stats, next.line])) await update($, shown, () => next)
}

let isBusy = false
let countedAt = 0
// Runs behind the session and never holds up a hook. Nothing it can hit is worth a message: the
// city keeps the numbers it has.
async function recount($: EngineInterface, isStart: boolean): Promise<void> {
  if (isBusy) return
  isBusy = true
  try {
    if (!(await canCount($))) {
      await show($, { stats: null, line: TOO_OLD, isRising: false })

      return
    }
    const saved = (await $.store.get('tally')) as Tally | undefined
    if (isStart && saved?.v === 1) await show($, { stats: statsOf(saved, await $.clock.now()), line: '', isRising: true })

    const home = await claudeFolder($)
    if (home === undefined || !(await $.fs.exists(`${home}/projects`).catch(() => false))) {
      if (saved === undefined) await show($, { stats: null, line: NO_HISTORY, isRising: false })

      return
    }
    const tally = await count($, home)
    countedAt = await $.clock.now()
    // Another session is counting: take its numbers once it is done.
    if (tally === undefined) $.clock.after(TURN_MS / 3, () => void recount($, saved === undefined))
    else await show($, { stats: statsOf(tally, countedAt), line: '', isRising: saved === undefined })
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

    // Not awaited: the first count of a long history can take a minute.
    void recount($, true)

    return started
  })

  on('session.attach', async ($, e, next) => {
    const result = await next(e)

    await applyLook($)

    return result
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)

    if ((await $.clock.now()) - countedAt > RECOUNT_MS) void recount($, false)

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
    const { stats, line, isRising } = await read($, shown)
    const source = stats === null ? drawEmpty(await $.clock.now(), DAYS, line) : drawCity(stats, isRising)

    return <Svg source={source} alt="__ALT__" />
  })
}
