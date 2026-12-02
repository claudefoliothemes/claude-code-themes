import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import type { Reading, Sample } from '../types'
import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'system-monitor'

const { theme, problems } = makeColors({
  label: 'System Monitor',
  only: 'dark',
  roles: { accent: '#6cf5d0', danger: '#ff6b5e', success: '#5fe39a', warning: '#ffc857', pro: '#c8a44e' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#07151b',
        'surface-1': '#0b1c23',
        'surface-2': '#0f232b',
        'surface-3': '#132a33',
        'text-primary': '#ecfaf8',
        'text-secondary': '#c2dcda',
        'text-muted': '#88a8a8',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#06141a', opacity: 0.45 } },
}

// ---- Live readings ----
// A small reader runs for the life of the session and prints one line of readings every few
// seconds; the row above the message box shows the latest. One reader per system, each in
// tools/shared in the repo: it only reads (CPU load and clock, memory, and a graphics card's
// load and temperature where the system reports them) and changes nothing. A reading the
// machine cannot give is left out of the row rather than guessed.
const reading = atom({ plugin: 'system-monitor', key: 'reading' } as const, null)

const WINDOWS_READER = ['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', "$ErrorActionPreference = 'SilentlyContinue'; $smi = (Get-Command nvidia-smi).Source; $chip = Get-CimInstance Win32_Processor | Select-Object -First 1; $total = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1MB); while ($true) { $cpu = ''; $mhz = ''; $p = Get-CimInstance Win32_PerfFormattedData_Counters_ProcessorInformation -Filter 'Name=''_Total'''; if ($p) { $cpu = [math]::Min(100, [int]$p.PercentProcessorUtility); $mhz = [int]($chip.MaxClockSpeed * $p.PercentProcessorPerformance / 100); } else { $cpu = [int](Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average; $mhz = [int]$chip.CurrentClockSpeed; }; $used = $total - [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1KB); $temp = ''; foreach ($space in 'root/LibreHardwareMonitor', 'root/OpenHardwareMonitor') { $hot = Get-CimInstance -Namespace $space -ClassName Sensor -Filter 'SensorType=''Temperature''' | Where-Object { $_.Identifier -match 'cpu' } | Sort-Object Value -Descending | Select-Object -First 1; if ($hot) { $temp = [int]$hot.Value; break }; }; $gpu = ''; if ($smi) { $gpu = (& $smi --query-gpu=utilization.gpu,temperature.gpu,memory.used,memory.total --format=csv,noheader,nounits | Select-Object -First 1) }; try { [Console]::Out.WriteLine('S|' + $cpu + '|' + $mhz + '|' + $temp + '|' + $used + '|' + $total + '|' + $gpu) } catch { exit }; Start-Sleep -Seconds 5; };"] as const
// Linux and Mac: one shell command that asks the system which it is.
const POSIX_READER = ['sh', '-c', "case \"$(uname -s)\" in\nDarwin)\ntotal=$(( $(sysctl -n hw.memsize 2>/dev/null || echo 0) / 1048576 ))\nhz=$(sysctl -n hw.cpufrequency 2>/dev/null)\nmhz=''\n[ -n \"$hz\" ] && mhz=$(( hz / 1000000 ))\nwhile :; do\ncpu=$(top -l 2 -n 0 -s 1 2>/dev/null | awk '/^CPU usage/{v=$7; sub(\"%\",\"\",v); idle=v} END{if(idle!=\"\") printf \"%d\", 100-idle}')\nused=$(vm_stat 2>/dev/null | awk '/page size of/{ps=$8} /^Pages active/{a=$3} /^Pages wired down/{w=$4} /^Pages occupied by compressor/{c=$5} END{if(ps) printf \"%d\", (a+w+c)*ps/1048576}')\necho \"S|$cpu|$mhz||$used|$total|\" || exit\nsleep 4\ndone\n;;\n*)\nsmi=$(command -v nvidia-smi 2>/dev/null)\nticks() { awk '/^cpu /{t=0; for(i=2;i<=9;i++) t+=$i; print t, $5+$6}' /proc/stat; }\nset -- $(ticks); pt=$1; pi=$2\nsleep 1\nwhile :; do\nset -- $(ticks); t=$1; i=$2\ncpu=''\n[ \"$t\" -gt \"$pt\" ] && cpu=$(( (100 * ((t - pt) - (i - pi))) / (t - pt) ))\npt=$t; pi=$i\nmhz=$(awk -F: '/^cpu MHz/{s+=$2; n++} END{if(n) printf \"%d\", s/n}' /proc/cpuinfo)\ntemp=''\nfor h in /sys/class/hwmon/hwmon*; do\ncase \"$(cat \"$h/name\" 2>/dev/null)\" in\ncoretemp|k10temp|zenpower|cpu_thermal|cpu-thermal) [ -r \"$h/temp1_input\" ] && temp=$(( $(cat \"$h/temp1_input\") / 1000 )); break;;\nesac\ndone\n[ -z \"$temp\" ] && [ -r /sys/class/thermal/thermal_zone0/temp ] && temp=$(( $(cat /sys/class/thermal/thermal_zone0/temp) / 1000 ))\nmem=$(awk '/^MemTotal/{t=$2} /^MemAvailable/{a=$2} END{printf \"%d|%d\", (t-a)/1024, t/1024}' /proc/meminfo)\ngpu=''\nif [ -n \"$smi\" ]; then\ngpu=$(\"$smi\" --query-gpu=utilization.gpu,temperature.gpu,memory.used,memory.total --format=csv,noheader,nounits 2>/dev/null | head -n 1)\nelse\nfor d in /sys/class/drm/card?/device; do\n[ -r \"$d/gpu_busy_percent\" ] || continue\ngt=''\nfor g in \"$d\"/hwmon/hwmon*/temp1_input; do [ -r \"$g\" ] && gt=$(( $(cat \"$g\") / 1000 )); done\nvu=''; vt=''\n[ -r \"$d/mem_info_vram_used\" ] && vu=$(( $(cat \"$d/mem_info_vram_used\") / 1048576 )) && vt=$(( $(cat \"$d/mem_info_vram_total\") / 1048576 ))\ngpu=\"$(cat \"$d/gpu_busy_percent\"), $gt, $vu, $vt\"\nbreak\ndone\nfi\necho \"S|$cpu|$mhz|$temp|$mem|$gpu\" || exit\nsleep 5\ndone\n;;\nesac"] as const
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

// The theme stands for the session; re-send it when a client attaches so one that joined late gets it.
async function applyLook($: EngineInterface): Promise<void> {
  const set = await $.theme.set(LOOK)

  $.ui.status(set.isDrawn ? undefined : set.reason)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await applyLook($)
    const started = await next(e)

    // Not awaited: the reader runs until the session ends.
    void watch($)

    return started
  })

  on('session.attach', async ($, e, next) => {
    const result = await next(e)

    await applyLook($)

    return result
  })

  // The live row: CPU, then memory, then the graphics card, each only if the machine reports it.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    // A theme turned on in the middle of a session gets no session.start, so start here too.
    void watch($)
    const now = await read($, reading)
    if (e.props.hasSurvey || now === null) return next(e)

    const { Box, Text } = $.ui.resolve(e)
    const memory = now.memUsed !== null && now.memTotal !== null && now.memTotal > 0 ? Math.round((100 * now.memUsed) / now.memTotal) : null

    return (
      <Box flexWrap="wrap">
        {now.cpu !== null ? (
          <Box>
            <Text dimColor>CPU </Text>
            <Text color={tone(now.cpu, 60, 85)}>
              {chart(now.history)} {Math.round(now.cpu)}%
            </Text>
            {now.mhz !== null ? <Text dimColor> · {(now.mhz / 1000).toFixed(1)} GHz</Text> : null}
            {now.temp !== null ? <Text color={tone(now.temp, 70, 85)}> · {Math.round(now.temp)}°C</Text> : null}
            <Text>{'   '}</Text>
          </Box>
        ) : null}
        {memory !== null && now.memUsed !== null && now.memTotal !== null ? (
          <Box>
            <Text dimColor>MEM </Text>
            <Text color={tone(memory, 75, 90)}>{memory}%</Text>
            <Text dimColor>
              {' '}
              · {gigabytes(now.memUsed)} of {gigabytes(now.memTotal)} GB
            </Text>
            <Text>{'   '}</Text>
          </Box>
        ) : null}
        {now.gpu !== null ? (
          <Box>
            <Text dimColor>GPU </Text>
            <Text color={tone(now.gpu, 60, 85)}>{Math.round(now.gpu)}%</Text>
            {now.gpuTemp !== null ? <Text color={tone(now.gpuTemp, 70, 85)}> · {Math.round(now.gpuTemp)}°C</Text> : null}
            {now.vramUsed !== null && now.vramTotal !== null ? (
              <Text dimColor>
                {' '}
                · {gigabytes(now.vramUsed)} of {gigabytes(now.vramTotal)} GB
              </Text>
            ) : null}
          </Box>
        ) : null}
      </Box>
    )
  })

  // Drawn once, as a plain image (cheaper than isInteractive's frame); the scene's own CSS moves it.
  // Never redraw it on a timer: each redraw blanks the backdrop and slows the app.
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.plugin !== $.plugin.name || e.props.scene !== SCENE_NAME) {
      return next(e)
    }
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="A dark circuit board with teal copper traces in bundles between a processor, a graphics chip, memory and a cooling fan, with small pulses of light on the traces" />
  })
}
