// ---- Live readings ----
// A small reader runs for the life of the session and prints one line of readings every few
// seconds; the row above the message box shows the latest. One reader per system, each in
// tools/shared in the repo: it only reads (CPU load and clock, memory, and a graphics card's
// load and temperature where the system reports them) and changes nothing. A reading the
// machine cannot give is left out of the row rather than guessed.
const reading = atom({ plugin: 'system-monitor', key: 'reading' } as const, null)

const WINDOWS_READER = ['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', __WINDOWS_READER__] as const
// Linux and Mac: one shell command that asks the system which it is.
const POSIX_READER = ['sh', '-c', __POSIX_READER__] as const
// A Windows folder starts with a drive letter or a network share; anything else is Linux or a Mac.
const WINDOWS_PATH = /^[A-Za-z]:[\\/]|^\\\\/

/** How many past CPU readings the little chart shows. */
const HISTORY = 16
const BARS = '▁▂▃▄▅▆▇█'

const toNumber = (text: string | undefined): number | null => {
  const trimmed = (text ?? '').trim()
  const value = Number(trimmed)

  return trimmed !== '' && Number.isFinite(value) ? value : null
}

// One line from a reader: S|cpu %|clock MHz|cpu temp C|memory used MB|memory total MB|gpu %, gpu temp C, vram used MB, vram total MB
function parseSample(line: string): Sample | null {
  const part = line.trim().split('|')
  if (part[0] !== 'S' || part.length < 7) return null
  const gpu = (part[6] ?? '').split(',')
  const sample: Sample = {
    cpu: toNumber(part[1]),
    mhz: toNumber(part[2]),
    temp: toNumber(part[3]),
    memUsed: toNumber(part[4]),
    memTotal: toNumber(part[5]),
    gpu: toNumber(gpu[0]),
    gpuTemp: toNumber(gpu[1]),
    vramUsed: toNumber(gpu[2]),
    vramTotal: toNumber(gpu[3]),
  }

  return sample.cpu === null && sample.memUsed === null ? null : sample
}

// A hot reload starts these over, and the old module's reader stops with it.
let isWatching = false
// Set once a reader could not start or died, so drawing the row does not keep retrying.
let hasStopped = false

async function watch($: EngineInterface): Promise<void> {
  if (isWatching || hasStopped) return
  isWatching = true
  let endedCleanly = false
  try {
    const argv = WINDOWS_PATH.test(await $.session.cwd()) ? WINDOWS_READER : POSIX_READER
    const stream = $.process.spawn({ argv })
    let rest = ''
    for (;;) {
      const step = await stream.next()
      if (step.done === true) {
        endedCleanly = step.value.code === 0
        break
      }
      if (step.value.stream !== 'stdout') continue
      rest += step.value.text
      const lines = rest.split('\n')
      rest = lines.pop() ?? ''
      for (const line of lines) {
        const sample = parseSample(line)
        if (sample === null) continue
        await update($, reading, (before): Reading => ({
          ...sample,
          history: [...(before?.history ?? []), sample.cpu ?? 0].slice(-HISTORY),
        }))
      }
    }
  } catch (error) {
    $.ui.log(`system-monitor: no readings: ${String(error)}`, { to: 'debug' })
  } finally {
    isWatching = false
    // A reader that died leaves no stale numbers on screen.
    if (!endedCleanly) {
      hasStopped = true
      try {
        await update($, reading, () => null)
      } catch {
        // The session is closing.
      }
    }
  }
}

const tone = (value: number, warm: number, hot: number) => (value >= hot ? 'error' : value >= warm ? 'warning' : 'success')
const gigabytes = (megabytes: number): string => (megabytes / 1024).toFixed(1)
const chart = (history: readonly number[]): string =>
  history.map(value => BARS[Math.min(7, Math.max(0, Math.floor(value / 12.5)))]).join('')
