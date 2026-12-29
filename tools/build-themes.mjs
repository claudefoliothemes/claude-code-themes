// Builds every theme mod from one config: node tools/build-themes.mjs [--out <dir>]
//
// Two kinds of theme:
// - a scene theme (tools/scenes/<name>.mjs exists): colors plus a moving SVG backdrop drawn by a
//   Backdrop render hook;
// - a still theme (`ground` in the config): colors plus a backdrop the app draws by itself (a
//   color or gradient), with no render hook and nothing moving.
// For each it writes <out>/<name>/ with plugin.json, hooks (register.tsx, make-colors, scene.js
// for scene themes) and a test, after checking every palette and scene. <out> defaults to the
// folder above tools/. A theme gets previews/icons/<name>.png as its listing icon once
// render-previews has made one. Run /reload-plugins after.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { makeColors } from './shared/make-colors.mjs'
import { READERS } from './shared/reader-scripts.mjs'
import { PUBLISHER, THEMES as PUBLIC_THEMES, VERSION } from './themes.config.mjs'

const TOOLS = dirname(fileURLToPath(import.meta.url))
const outFlag = process.argv.indexOf('--out')
const OUT = outFlag > -1 ? process.argv[outFlag + 1] : join(TOOLS, '..')

// Private themes (tools/private-themes.config.mjs, scenes in tools/scenes-private/) build only
// into this folder, never into another --out such as the public repo, which doesn't carry them.
const privateThemes = async (include) => {
  const file = join(TOOLS, 'private-themes.config.mjs')
  if (!include || !existsSync(file)) return []
  return (await import(pathToFileURL(file).href)).THEMES.map((t) => ({ ...t, private: true }))
}
// A name as a string in the written code: single quotes, or double when the name has an apostrophe.
const lit = (s) => (s.includes("'") ? JSON.stringify(s) : `'${s}'`)
const sceneFile = (t) => join(TOOLS, t.private ? 'scenes-private' : 'scenes', `${t.name}.mjs`)
const THEMES = [...PUBLIC_THEMES, ...(await privateThemes(outFlag === -1))]

// A clock theme's scene runs one 24-hour cycle built to start at noon; this delay marks it.
const CLOCK_MARK = '-43200.01s'
// A calendar theme (also a clock theme) carries __WEEKDAYi__, __MONTHi__ and __DAYi__ for today
// and the following days, __TZ__ and __SEASON__; its render hook fills them in.
const CALENDAR_DAYS = 7
const CALENDAR_MARKS = ['__TZ__', '__SEASON__', ...Array.from({ length: CALENDAR_DAYS }, (_, i) => [`__WEEKDAY${i}__`, `__MONTH${i}__`, `__DAY${i}__`]).flat()]

const modeOf = (t) => t.mode ?? 'dark'

// A monitor theme (config `monitor: true`) also shows live system readings in a row above the
// message box. Its code and its three reader scripts live in tools/shared; the readers are put
// into the module as text, since a mod can't read its own files at run time.
const shared = (name) => readFileSync(join(TOOLS, 'shared', name), 'utf8')
const MONITOR_TOP = shared('monitor.top.tsx')
  .replace('__WINDOWS_READER__', () => JSON.stringify(READERS.windows))
  .replace('__POSIX_READER__', () => JSON.stringify(READERS.posix))
const MONITOR_HOOKS = shared('monitor.hooks.tsx')

// A plain value as TypeScript source: { key: 'text', list: [1, 2] }.
const toTs = (v) =>
  Array.isArray(v) ? `[${v.map(toTs).join(', ')}]`
    : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${k}: ${toTs(x)}`).join(', ')} }`
      : typeof v === 'string' ? `'${v}'` : String(v)

const palette = (t) => `const { theme, problems } = makeColors({
  label: ${lit(t.label)},
  only: '${modeOf(t)}',
  roles: { ${Object.entries(t.roles).map(([k, v]) => `${k}: '${v}'`).join(', ')} },
  ${modeOf(t)}: {
    gray: {
      anchors: {
${Object.entries(t.anchors).map(([k, v]) => `        '${k}': '${v}',`).join('\n')}
      },
    },
  },
})`

const lifecycle = `// The theme stands for the session; re-send it when a client attaches so one that joined late gets it.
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

    return next(e)
  })

  on('session.attach', async ($, e, next) => {
    const result = await next(e)

    await applyLook($)

    return result
  })`

// A monitor theme starts its reader from the theme's own session.start hook, because a module
// may hook an event only once.
const START = '    await applyLook($)\n\n    return next(e)\n  })'
if (lifecycle.split(START).length !== 2) throw new Error('monitor: the session.start hook moved')
const monitorLifecycle = lifecycle.replace(START, () => '    await applyLook($)\n    const started = await next(e)\n\n    // Not awaited: the reader runs until the session ends.\n    void watch($)\n\n    return started\n  })')

// A theme with sound (config `sound`, the shape of ThemeSound) asks for its look with the sound
// first. A Claude Code from before theme sound refuses the whole look then, so it asks again
// without it and stops trying. The idea is from Anthropic's theme-examples plugin.
const SET = '  const set = await $.theme.set(LOOK)\n'
if (lifecycle.split(SET).length !== 2) throw new Error('sound: applyLook moved')
const soundLifecycle = (text) => text.replace(SET, () => `  let set: Awaited<ReturnType<EngineInterface['theme']['set']>> | undefined
  if (!isSoundRefused) {
    try {
      set = await $.theme.set({ ...LOOK, sound: SOUND } as ThemeSetArgs)
    } catch {
      isSoundRefused = true
    }
  }
  set ??= await $.theme.set(LOOK)
`)
const soundBlock = (t) => `
// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = ${toTs(t.sound)}
// Set once a Claude Code from before theme sound has refused it.
let isSoundRefused = false
`
// A shader theme with a clock in it (config `wallClock`) sets the hands from this computer's
// time. The shader takes them as `values`; once a minute the backdrop is asked to draw again, and
// a redraw that changes only those numbers keeps the shader running and eases the hands on.
const wallClockLifecycle = (text) => text.replace(START, () => `    await applyLook($)
    if (!isTicking) {
      isTicking = true
      $.clock.every(60_000, () => $.ui.invalidate('ui.render'))
    }

    return next(e)
  })`)
const wallClockBlock = `
// Where the scene's clock hands point at this computer's time: each hand as the two parts of its
// direction (across, then up), which is what the shader's \`values\` take.
const clockHands = (): { hourX: number; hourY: number; minuteX: number; minuteY: number } => {
  const now = new Date()
  const minute = now.getMinutes() + now.getSeconds() / 60
  const hourTurn = (((now.getHours() % 12) + minute / 60) / 12) * 2 * Math.PI
  const minuteTurn = (minute / 60) * 2 * Math.PI

  return { hourX: Math.sin(hourTurn), hourY: Math.cos(hourTurn), minuteX: Math.sin(minuteTurn), minuteY: Math.cos(minuteTurn) }
}
// Set once the minute timer is running, so a second session.start does not start another.
let isTicking = false
`
// A shader theme whose sky follows the day (config `wallClock: 'day'`) takes one hand instead:
// where this computer's time stands on a 24-hour dial, midnight at the top.
const dayClockBlock = `
// Where this computer's time of day stands on a 24-hour dial, midnight at the top, as the two
// parts of its direction (across, then up), which is what the shader's \`values\` take.
const clockHands = (): { dayX: number; dayY: number } => {
  const now = new Date()
  const turn = ((now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600) / 24) * 2 * Math.PI

  return { dayX: Math.sin(turn), dayY: Math.cos(turn) }
}
// Set once the minute timer is running, so a second session.start does not start another.
let isTicking = false
`
const lifecycleFor = (t) => {
  if (t.wallClock && (t.monitor || !t.shader)) throw new Error(`${t.name}: wallClock is for shader themes without a monitor`)
  const base = t.monitor ? monitorLifecycle : lifecycle
  const withSound = t.sound ? soundLifecycle(base) : base

  return t.wallClock ? wallClockLifecycle(withSound) : withSound
}

const sceneRegister = (t) => `${t.monitor ? "import { atom, read, update } from 'claude-code'\n" : ''}import type { ${t.shader ? 'ElementConstructor, ' : ''}EngineInterface, Register, ThemeSetArgs } from 'claude-code'

${t.monitor ? "import type { Reading, Sample } from '../types'\n" : ''}import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = '${t.name}'

${palette(t)}

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '${t.tint}', opacity: ${t.opacity} } },
}
${t.sound ? soundBlock(t) : ''}${t.clock ? `
// The scene's sky runs one 24-hour cycle, built to start at noon. Start it at the local time of
// day instead, so dawn, sunset and night match this computer's clock. Each render (session start,
// a client attaching) reads the clock again; between renders the CSS keeps time by itself.
const CLOCK_MARK = '${CLOCK_MARK}'
const atLocalTime = (): string => {
  const now = new Date()
  const seconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()

  return ${t.calendar ? 'withCalendar(SCENE.split(CLOCK_MARK).join(`-${seconds}s`), now)' : 'SCENE.split(CLOCK_MARK).join(`-${seconds}s`)'}
}
` : ''}${t.calendar ? `
// The scene also carries calendar marks: the names and numbers of today and the next six days
// (each shown from its local midnight, so the date turns over while the app stays open), the time
// zone's short name, and the season, which flips for time zones south of the equator.
const SOUTHERN = /^(Australia|Antarctica)\\/|^America\\/(Argentina|Sao_Paulo|Santiago|Montevideo|Asuncion|La_Paz)|^Pacific\\/(Auckland|Chatham|Fiji|Tongatapu|Noumea)|^Africa\\/(Johannesburg|Maputo|Windhoek|Harare|Gaborone|Lusaka)|^Indian\\/(Mauritius|Reunion)/
const clean = (text: string): string => text.replace(/[<>&]/g, '')
const withCalendar = (scene: string, now: Date): string => {
  let source = scene
  for (let i = 0; i < ${CALENDAR_DAYS}; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)

    source = source
      .split(\`__WEEKDAY\${i}__\`).join(clean(day.toLocaleDateString(undefined, { weekday: 'long' })))
      .split(\`__MONTH\${i}__\`).join(clean(day.toLocaleDateString(undefined, { month: 'long' })))
      .split(\`__DAY\${i}__\`).join(String(day.getDate()))
  }
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''
  const tz = new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' }).formatToParts(now).find(part => part.type === 'timeZoneName')?.value ?? ''
  const month = (now.getMonth() + (SOUTHERN.test(zone) ? 6 : 0)) % 12
  const season = month === 11 || month < 2 ? 'winter' : month < 5 ? 'spring' : month < 8 ? 'summer' : 'autumn'

  return source.split('__TZ__').join(clean(tz)).split('__SEASON__').join(season)
}
` : ''}
${t.wallClock === 'day' ? dayClockBlock : t.wallClock ? wallClockBlock : ''}${t.monitor ? MONITOR_TOP + '\n' : ''}${lifecycleFor(t)}
${t.monitor ? MONITOR_HOOKS : ''}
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
${t.shader ? `    const still = <Svg source={${t.clock ? 'atLocalTime()' : 'SCENE'}} alt="${t.alt}" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string${t.wallClock ? '; values?: Record<string, number>' : ''} }> }

    return Shader === undefined ? still : <Shader module="./shader.ts"${t.wallClock ? ' values={clockHands()}' : ''}>{still}</Shader>` : `
    return <Svg source={${t.clock ? 'atLocalTime()' : 'SCENE'}} alt="${t.alt}" />`}
  })
}
`

// A kit theme (config `kit`) brings its own modules, from tools/shared/<kit>/: register.tsx with
// the palette, glass, and sound filled in, plus its other modules, its types, and its test. Its
// scene file only draws an example, for the previews and the checks below.
const KITS = {
  'stats-city': { modules: ['city.ts', 'tally.ts'], test: 'city.test.tsx' },
  'power-cells': { modules: ['cells.ts', 'limits.ts'], test: 'cells.test.tsx' },
}
const kitFile = (t, name) => {
  let text = readFileSync(join(TOOLS, 'shared', t.kit, name), 'utf8').replace(/(from '\.[^']*)\.ts'/g, "$1.js'")
  const fill = {
    PALETTE: palette(t),
    GLASS: `{ blur: 0, tint: '${t.tint}', opacity: ${t.opacity} }`,
    SOUND: soundBlock(t).trimStart(),
    SET: soundLifecycle(SET).trimEnd(),
    ALT: t.alt,
  }
  for (const [mark, value] of Object.entries(fill)) text = text.split(`__${mark}__`).join(value)
  return text
}

const stillRegister = (t) => `import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

${palette(t)}

// A still ground the app draws by itself: no render hook, nothing moving.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: ${toTs(t.ground)},
}

${lifecycle}
}
`

const sceneTest = (t) => `import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: '${t.name}',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: '${t.name}', plugin: '${t.name}', glass: { blur: 0, tint: '${t.tint}', opacity: ${t.opacity} } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
`

// A clock theme's scene must start at the local time of day, not at the noon it was built with.
const clockTest = (t) => `import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: '${t.name}',
  component: 'Backdrop',
  requestId: 'backdrop',
  surface: 'desktop',
  props: { scene: '${t.name}', plugin: '${t.name}', glass: { blur: 0, tint: '${t.tint}', opacity: ${t.opacity} } },
} as const

test('the sky starts at the local time of day', async $ => {
  const ui = await $.ui.mount(BACKDROP)
  const svg = await ui.find({ type: 'Svg' })
  const source = String((svg as { props?: { source?: unknown } } | undefined)?.props?.source ?? '')
  const now = new Date()
  const seconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()
  const start = Number(source.match(/ 86400s steps\\(\\d+,end\\) -(\\d+)s infinite/)?.[1])
  const apart = Math.abs(start - seconds)

  expect(source.includes('${CLOCK_MARK}')).toBe(false)
  expect(Math.min(apart, 86400 - apart) <= 2).toBe(true)
  await ui.unmount()
})
`

// A calendar theme's scene must show today's date and a season, with no mark left unfilled.
const calendarTest = (t) => `import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: '${t.name}',
  component: 'Backdrop',
  requestId: 'backdrop',
  surface: 'desktop',
  props: { scene: '${t.name}', plugin: '${t.name}', glass: { blur: 0, tint: '${t.tint}', opacity: ${t.opacity} } },
} as const

test('the calendar fills in today, the time zone and the season', async $ => {
  const ui = await $.ui.mount(BACKDROP)
  const svg = await ui.find({ type: 'Svg' })
  const source = String((svg as { props?: { source?: unknown } } | undefined)?.props?.source ?? '')

  expect(/__(WEEKDAY|MONTH|DAY)\\d+__|__TZ__|__SEASON__/.test(source)).toBe(false)
  expect(source.includes(\`>\${new Date().getDate()}</text>\`)).toBe(true)
  expect(/\\.s-(spring|summer|autumn|winter)\\{display:inline\\}/.test(source)).toBe(true)
  await ui.unmount()
})
`

const stillTest = (t) => `import { expect, test } from 'claude-code/testing'

test('session start sets the colors and a still ground', async ($, on) => {
  const sets: unknown[] = []

  on('theme.set', (_, e) => {
    sets.push(e)

    return { value: { isDrawn: true, requestId: 'theme' } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const look = sets[0] as { colors?: { label: string }; backdrop?: { gradient?: unknown; color?: unknown } }

  expect(look.colors?.label).toBe(${lit(t.label)})
  expect(look.backdrop?.gradient !== undefined || look.backdrop?.color !== undefined).toBe(true)
})
`

// A color theme can carry the same palette for the terminal (`terminal` in the config). It goes in
// the plugin's themes folder, where Claude Code's /theme picker lists it.
const blend = (from, to, share) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(from.slice(i, i + 2), 16) * (1 - share) + parseInt(to.slice(i, i + 2), 16) * share).toString(16).padStart(2, '0')).join('')
const terminalTheme = (t) => {
  const c = t.terminal
  const lighter = (color) => blend(color, '#ffffff', 0.35)
  const overrides = {
    claude: c.accent, claudeShimmer: lighter(c.accent), text: c.text, inverseText: c.back, inactive: c.muted, inactiveShimmer: lighter(c.muted), subtle: c.faint,
    suggestion: c.blue, permission: c.blue, permissionShimmer: lighter(c.blue), remember: c.purple,
    success: c.green, error: c.red, warning: c.yellow, warningShimmer: lighter(c.yellow), merged: c.purple,
    promptBorder: c.faint, promptBorderShimmer: lighter(c.faint), planMode: c.cyan, autoAccept: c.purple, bashBorder: c.pink, ide: c.blue, fastMode: c.orange, fastModeShimmer: lighter(c.orange),
    diffAdded: blend(c.back, c.green, 0.2), diffRemoved: blend(c.back, c.red, 0.22), diffAddedDimmed: blend(c.back, c.green, 0.1), diffRemovedDimmed: blend(c.back, c.red, 0.11),
    diffAddedWord: blend(c.back, c.green, 0.38), diffRemovedWord: blend(c.back, c.red, 0.42),
    userMessageBackground: c.raised, userMessageBackgroundHover: c.lifted, bashMessageBackgroundColor: c.raised, memoryBackgroundColor: c.raised, selectionBg: c.lifted, composerSidebarBackground: c.raised,
    rate_limit_fill: c.accent, rate_limit_empty: c.lifted, briefLabelYou: c.blue, briefLabelClaude: c.accent,
  }
  for (const name of ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'cyan']) overrides[`${name}_FOR_SUBAGENTS_ONLY`] = c[name]
  return { name: t.label, base: modeOf(t), overrides }
}

const failures = []
for (const t of THEMES) {
  const mode = modeOf(t)
  const { problems } = makeColors({ label: t.label, only: mode, roles: t.roles, [mode]: { gray: { anchors: t.anchors } } })
  const unpainted = problems.filter((p) => p.startsWith("Desktop won't paint"))
  if (unpainted.length) failures.push(`${t.name}: ${unpainted[0]}`)
  if (t.ground) continue
  const svg = (await import(pathToFileURL(sceneFile(t)).href)).default()
  if (t.clock && !svg.includes(CLOCK_MARK)) failures.push(`${t.name}: a clock theme without the ${CLOCK_MARK} start mark`)
  if (t.calendar && !t.clock) failures.push(`${t.name}: a calendar theme must also be a clock theme`)
  if (t.calendar) for (const mark of CALENDAR_MARKS) if (!svg.includes(mark)) failures.push(`${t.name}: a calendar theme without ${mark}`)
  const media = (svg.match(/@media/g) ?? []).length
  if (media !== 1 || !svg.includes('@media (prefers-reduced-motion:reduce)')) failures.push(`${t.name}: an @media rule other than reduced-motion`)
  if (svg.includes('shape-rendering')) failures.push(`${t.name}: shape-rendering`)
  if (svg.length > 131072) failures.push(`${t.name}: ${svg.length} characters, over 131072`)
  // The app reads a slash and an asterisk side by side as the start of a comment and refuses the
  // whole picture. A scene made of text characters can hold that pair by accident.
  if (svg.includes('/*') || svg.includes('*/')) failures.push(`${t.name}: a slash next to an asterisk, which the app reads as a comment`)
  // A tag that names an attribute twice is not valid SVG: the app refuses the whole picture,
  // and the theme's animation with it. Two themes shipped that way before this check.
  for (const tag of svg.match(/<[a-zA-Z][^<>]*>/g) ?? []) {
    const names = [...tag.matchAll(/\s([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("[^"]*"|'[^']*')/g)].map((m) => m[1])
    const twice = names.find((n, i) => names.indexOf(n) !== i)
    if (twice) { failures.push(`${t.name}: the attribute ${twice} appears twice in ${tag.slice(0, 80)}`); break }
  }
  t.svg = svg
}
if (failures.length) {
  console.error(failures.join('\n'))
  process.exit(1)
}

for (const t of THEMES) {
  const dir = join(OUT, t.name)
  mkdirSync(join(dir, '.claude-plugin'), { recursive: true })
  mkdirSync(join(dir, 'hooks'), { recursive: true })
  mkdirSync(join(dir, 'tests'), { recursive: true })
  writeFileSync(join(dir, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: t.name, version: t.version ?? VERSION, description: t.description, ...PUBLISHER, ...(t.monitor || t.kit ? { types: './types/index.d.ts' } : {}) }, null, 2) + '\n')
  writeFileSync(join(dir, 'hooks', 'hooks.json'), '{ "modules": ["./register.tsx"] }\n')
  writeFileSync(join(dir, 'hooks', 'register.tsx'), t.kit ? kitFile(t, 'register.tsx') : t.ground ? stillRegister(t) : sceneRegister(t))
  if (t.kit) {
    mkdirSync(join(dir, 'types'), { recursive: true })
    for (const name of KITS[t.kit].modules) writeFileSync(join(dir, 'hooks', name), kitFile(t, name))
    writeFileSync(join(dir, 'types', 'index.d.ts'), kitFile(t, 'index.d.ts'))
  } else if (!t.ground) {
    writeFileSync(join(dir, 'hooks', 'scene.js'), `// Generated by tools/build-themes.mjs from tools/${t.private ? 'scenes-private' : 'scenes'}/${t.name}.mjs.\nexport const SCENE = ${JSON.stringify(t.svg)}\n`)
    writeFileSync(join(dir, 'hooks', 'scene.d.ts'), `/** The ${t.name} backdrop: one SVG document. */\nexport declare const SCENE: string\n`)
  }
  copyFileSync(join(TOOLS, 'shared', 'make-colors.js'), join(dir, 'hooks', 'make-colors.js'))
  copyFileSync(join(TOOLS, 'shared', 'make-colors.d.ts'), join(dir, 'hooks', 'make-colors.d.ts'))
  writeFileSync(join(dir, 'tests', t.ground ? 'theme.test.tsx' : 'backdrop.test.tsx'), t.kit ? kitFile(t, KITS[t.kit].test) : t.ground ? stillTest(t) : sceneTest(t))
  if (t.clock) writeFileSync(join(dir, 'tests', 'clock.test.tsx'), clockTest(t))
  if (t.terminal) {
    mkdirSync(join(dir, 'themes'), { recursive: true })
    writeFileSync(join(dir, 'themes', `${t.name}.json`), JSON.stringify(terminalTheme(t), null, 2) + '\n')
  }
  // A shader theme's GPU scene: tools/shaders/<name>.ts, shipped beside the register module.
  if (t.shader) copyFileSync(join(TOOLS, 'shaders', `${t.name}.ts`), join(dir, 'hooks', 'shader.ts'))
  if (t.monitor) {
    mkdirSync(join(dir, 'types'), { recursive: true })
    copyFileSync(join(TOOLS, 'shared', 'monitor.types.d.ts'), join(dir, 'types', 'index.d.ts'))
    copyFileSync(join(TOOLS, 'shared', 'monitor.test.tsx'), join(dir, 'tests', 'monitor.test.tsx'))
  }
  if (t.calendar) writeFileSync(join(dir, 'tests', 'calendar.test.tsx'), calendarTest(t))
  const icon = join(TOOLS, '..', 'previews', 'icons', `${t.name}.png`)
  if (existsSync(icon)) copyFileSync(icon, join(dir, '.claude-plugin', 'icon.png'))
  console.log(`${t.name}: ${t.ground ? 'still' : `${t.svg.length} chars`}${existsSync(icon) ? ', icon' : ''}`)
}
