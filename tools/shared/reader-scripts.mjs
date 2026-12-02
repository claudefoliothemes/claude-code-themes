// The System Monitor theme's three reader scripts, as the text the theme hands to each system.
// Comments and blank lines are dropped. The PowerShell one is folded onto a single line, because
// it travels as one command-line argument; the two shell ones keep their lines.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const lines = (file) => readFileSync(join(HERE, file), 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))

export const READERS = {
  windows: lines('system-monitor.ps1').map((l) => (l.endsWith('{') ? `${l} ` : `${l}; `)).join('').trim(),
  linux: lines('system-monitor.linux.sh').join('\n'),
  macos: lines('system-monitor.macos.sh').join('\n'),
}
// Linux and Mac share one shell command that asks the system which it is.
READERS.posix = ['case "$(uname -s)" in', 'Darwin)', READERS.macos, ';;', '*)', READERS.linux, ';;', 'esac'].join('\n')
