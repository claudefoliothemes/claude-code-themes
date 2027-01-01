// Pixel Lighthouse Live's picture for wherever its shader (tools/shaders/pixel-lighthouse-live.ts)
// does not play: the same pixel-art night, square for square, from one frame of the shader packed
// in ./_pixel-lighthouse-grid.mjs (scratchpad batch111/lighthouse/bake.ts makes it). The sky and
// the sea are plain bars with a checkered row under each seam. Over them the clouds drift, glints
// slide along the water, the moon's path shimmers, foam comes and goes at the rocks, the boat and
// the dinghy rock, the buoy blinks, smoke climbs from the chimney, moths circle the porch lamp,
// and the beam swings slowly between the sky and the sea, put out behind the chat. Once every
// fifty seconds the horn sounds: the lamp flares, a ring of light runs out over the water, the
// gulls go up and come back, the seal lifts its head, and the cat opens its eyes.
// Every change is a step on the shared 0.1 s tick. With motion off the night is calm and still.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'
import { BACK, BOAT, BUOY, COLS, DINGHY, FOAM, LAND, PAL, ROWS, SIDE } from './_pixel-lighthouse-grid.mjs'

// As in the shader: the horizon's row, and the lamp's row and how far it is from the right side.
const SEA = 70
const LAMP_X = 15
const LAMP_Y = 140
// How often the horn sounds here, when in that time, and how long its show lasts, in seconds.
const CYCLE = 50
const HORN_AT = 11
const HORN = 4.5
// How wide the two tiles of glints are, in squares: the even rows' and the odd rows'.
const GLINT = [99, 117]

export default function scene() {
  const rnd = rng(0x71a4)
  const cell = H / ROWS
  // A row of the shader counts up from the foot; here it counts down from the top.
  const top = (gy, h = 1) => ROWS - gy - h
  // Runs of squares are strokes a square thick, a hair wider so no seam shows between rows.
  const runs = (list) => `<g transform="translate(0 .5)" fill="none" stroke-width="1.04">${list.map(([color, d]) => `<path d="${d}" stroke="${color}"/>`).join('')}</g>`
  const line = (d, color, more = '') => `<path transform="translate(0 .5)" d="${d}" fill="none" stroke="${color}" stroke-width="1.04"${more}/>`
  const box = (gx, gy, w, h, fill, more = '') => `<rect x="${gx}" y="${top(gy, h)}" width="${w}" height="${h}" fill="${fill}"${more}/>`
  // Keyframes from a list of moments, each a time in seconds and what is true from then on.
  const frames = (name, cycle, list) => `@keyframes ${name}{${list.map(([t, css]) => `${f((t / cycle) * 100)}%{${css}}`).join('')}}`
  const play = (name, seconds, late = 0) => `animation:${name} ${onTick(seconds)}s steps(1,end) ${late ? `-${onTick(late)}s ` : ''}infinite`
  let css = ''

  // The sky and the sea: plain bars, and a checkered row under every seam.
  const SKY = [[150, 180, 1], [128, 150, 2], [108, 128, 3], [90, 108, 4], [78, 90, 5], [SEA, 78, 6]]
  const WATER = [[60, SEA, 17], [40, 60, 16], [0, 40, 15]]
  let bars = ''
  for (const [from, to, color] of [...SKY, ...WATER]) bars += box(0, from, COLS, to - from, PAL[color])
  for (const [gy, color] of [[149, 1], [127, 2], [107, 3], [89, 4], [77, 5], [59, 17], [39, 16]]) bars += line(`M${gy % 2} ${top(gy)}H${COLS}`, PAL[color], ' stroke-dasharray="1 1"')
  const skyAt = (gy) => PAL[SKY.find(([from]) => gy >= from)[2]]

  // A few of the brighter stars twinkle: a square of sky comes and goes over each.
  const bright = [...BACK.find(([color]) => color === PAL[8])[1].matchAll(/M(\d+) (\d+)h1/g)].map((m) => [+m[1], +m[2]])
  let twinkles = ''
  bright.filter((_, k) => k % 2 === 0).slice(0, 22).forEach(([x, j], k) => {
    twinkles += `<rect x="${x}" y="${j}" width="1" height="1" fill="${skyAt(ROWS - 1 - j)}" opacity="0" style="${play('pl-wink', [2.4, 3.2, 4][k % 3], (k * 0.7) % 2.4)}"/>`
  })
  css += '@keyframes pl-wink{0%{opacity:0}50%{opacity:.6}}'

  // Clouds in two rows, each a strip that slides left a square at a time and comes round again.
  const small = (x, gy) => [`M${x + 5} ${top(gy)}h18M${x + 5} ${top(gy + 1)}h18M${x + 8} ${top(gy + 2)}h11M${x + 8} ${top(gy + 3)}h11M${x + 11} ${top(gy + 4)}h5`, `M${x + 5} ${top(gy + 2)}h3M${x + 19} ${top(gy + 2)}h4M${x + 8} ${top(gy + 4)}h3M${x + 16} ${top(gy + 4)}h3M${x + 11} ${top(gy + 5)}h5`]
  const big = (x, gy) => [`M${x + 6} ${top(gy)}h35M${x + 6} ${top(gy + 1)}h35M${x + 6} ${top(gy + 2)}h35M${x + 10} ${top(gy + 3)}h25M${x + 10} ${top(gy + 4)}h25M${x + 10} ${top(gy + 5)}h25M${x + 16} ${top(gy + 6)}h12M${x + 16} ${top(gy + 7)}h12`, `M${x + 6} ${top(gy + 3)}h4M${x + 35} ${top(gy + 3)}h6M${x + 10} ${top(gy + 6)}h6M${x + 28} ${top(gy + 6)}h7M${x + 16} ${top(gy + 8)}h12`]
  const strip = (shape, tile, heights, body, lit) => {
    let low = ''
    let high = ''
    for (let k = 0; k * tile < COLS + heights.length * tile; k++) {
      const gy = heights[k % heights.length]
      if (gy === null) continue
      const [a, b] = shape(k * tile, gy)
      low += a
      high += b
    }
    return line(low, PAL[body]) + line(high, PAL[lit])
  }
  const clouds =
    `<g style="animation:pl-drift-a ${onTick(184 * 2.8)}s steps(184) infinite">${strip(small, 46, [157, null, 162, 153], 12, 13)}</g>` +
    `<g style="animation:pl-drift-b ${onTick(222 * 1.5)}s steps(222) infinite">${strip(big, 74, [112, null, 117], 13, 14)}</g>`
  css += '@keyframes pl-drift-a{to{transform:translateX(-184px)}}@keyframes pl-drift-b{to{transform:translateX(-222px)}}'

  // A shooting star, once every twenty seconds, down the sky left of the chat.
  let streak = ''
  for (let k = 0; k < 5; k++) streak += `<rect x="${k * 2}" y="${-k}" width="2" height="1" fill="${PAL[k < 2 ? 8 : 7]}"/>`
  const fall = [[0, 'opacity:0']]
  for (let n = 0; n < 8; n++) fall.push([6 + n * 0.1, `opacity:1;transform:translate(${SIDE + 50 - n * 6}px,${top(176 - n * 3)}px)`])
  fall.push([6.8, 'opacity:0'])
  css += frames('pl-fall', 20, fall)
  const shooting = `<g opacity="0" style="${play('pl-fall', 20)}">${streak}</g>`

  // Glints: short dashes on every row of the sea, more of them toward the horizon. The even rows
  // slide one way and the odd rows the other.
  const glints = (odd) => {
    const wide = GLINT[odd]
    let d = ''
    for (let gy = odd; gy < SEA; gy += 2) {
      const few = gy >= 58 ? 0.45 : gy >= 40 ? 0.62 : 0.74
      for (let x = 0; x < wide - 8; x += 9) if (rnd() > few) d += `M${x + Math.floor(rnd() * 3)} ${top(gy) - top(SEA - 1)}h${2 + Math.floor(rnd() * 4)}`
    }
    return `<pattern id="plGlint${odd}" width="${wide}" height="${SEA}" patternUnits="userSpaceOnUse">${line(d, PAL[18])}</pattern>`
  }
  const sea =
    `<g transform="translate(0 ${top(SEA - 1)})">` +
    `<rect x="-${GLINT[0]}" width="${COLS + 2 * GLINT[0]}" height="${SEA}" fill="url(#plGlint0)" style="animation:pl-slide-a ${onTick(GLINT[0] * 1.2)}s steps(${GLINT[0]}) infinite"/>` +
    `<rect x="-${GLINT[1]}" width="${COLS + 2 * GLINT[1]}" height="${SEA}" fill="url(#plGlint1)" style="animation:pl-slide-b ${onTick(GLINT[1] * 1.6)}s steps(${GLINT[1]}) infinite"/></g>`
  css += `@keyframes pl-slide-a{to{transform:translateX(-${GLINT[0]}px)}}@keyframes pl-slide-b{to{transform:translateX(${GLINT[1]}px)}}`

  // The moon's path on the water: wider toward you, some of it steady and the rest in two lots
  // that take turns.
  const MOON_X = SIDE + 26
  const path = ['', '', '', '', '', '']
  for (let gy = 0; gy < SEA; gy++) {
    const reach = 2.5 + (SEA - gy) * 0.13
    for (let lot = 0; lot < 3; lot++) {
      if (rnd() > 0.58) continue
      const len = 2 + Math.floor(rnd() * 4)
      const x = Math.round(MOON_X - reach + rnd() * (2 * reach - len))
      const isCore = Math.abs(x + len / 2 - MOON_X) < reach * 0.45
      path[lot * 2 + (isCore ? 0 : 1)] += `M${x} ${top(gy)}h${len}`
    }
  }
  const lot = (k) => line(path[k * 2], PAL[9]) + line(path[k * 2 + 1], PAL[19])
  const moonPath = lot(0) + `<g style="${play('pl-turn-a', 1.6)}">${lot(1)}</g><g opacity="0" style="${play('pl-turn-b', 1.6)}">${lot(2)}</g>`
  css += '@keyframes pl-turn-a{0%{opacity:1}50%{opacity:0}}@keyframes pl-turn-b{0%{opacity:0}50%{opacity:1}}'

  // Foam where the swell washes up the rocks and back.
  const foam =
    line(FOAM[0], PAL[21]) +
    `<g opacity="0" style="${play('pl-foam-a', 8)}">${line(FOAM[0], PAL[20])}</g>` +
    `<g opacity="0" style="${play('pl-foam-b', 8)}">${line(FOAM[1], PAL[21])}</g>`
  css += frames('pl-foam-a', 8, [[0, 'opacity:0'], [1, 'opacity:1'], [4.4, 'opacity:0']]) + frames('pl-foam-b', 8, [[0, 'opacity:0'], [1.8, 'opacity:1'], [3.6, 'opacity:0']])

  // The horn's ring of light: nine rings, each wider than the last, one after another.
  const RING_X = COLS - 52
  const RING_Y = top(24) + 0.5
  let ring = ''
  for (let n = 0; n < 9; n++) {
    const since = 0.3 + n * 0.5
    const reach = 24 + (since + 0.25) * 44
    ring += `<ellipse cx="${RING_X}" cy="${RING_Y}" rx="${f(reach)}" ry="${f(reach / 2.6)}" fill="none" stroke="${PAL[19]}" stroke-width="${f(2 - n * 0.12)}"${n > 4 ? ' stroke-dasharray="1 1"' : ''} opacity="0" style="${play(`pl-ring${n}`, CYCLE)}"/>`
    css += frames(`pl-ring${n}`, CYCLE, [[0, 'opacity:0'], [HORN_AT + since, `opacity:${f(0.85 - n * 0.06)}`], [HORN_AT + since + 0.5, 'opacity:0']])
  }

  // The fishing boat and the dinghy, rocking a square up and down, and the buoy with its light.
  const boat = `<g style="${play('pl-rock', 7)}">${runs(BOAT)}</g>`
  const dinghy = `<g style="${play('pl-rock', 7.8, 2)}">${runs(DINGHY)}</g>`
  css += '@keyframes pl-rock{0%{transform:translateY(0)}50%{transform:translateY(1px)}}'
  const [bx, bj] = BUOY.find(([color]) => color === PAL[34])[1].match(/M(\d+) (\d+)/).slice(1).map(Number)
  const buoy = runs(BUOY) + `<g opacity="0" style="${play('pl-blink', 3.2)}"><path d="M${bx - 1} ${bj}h3v1h-3zM${bx} ${bj - 1}h1v3h-1z" fill="${PAL[33]}"/><rect x="${bx}" y="${bj}" width="1" height="1" fill="${PAL[61]}"/></g>`
  css += '@keyframes pl-blink{0%{opacity:1}25%{opacity:0}}'

  // The gulls: two by the seal and one on the cottage's roof. At the horn each goes up, wheels
  // about, and settles where it was.
  const sitting = `<path d="M0 0h3v1h-3zM2 -1h1v1h-1z" fill="${PAL[60]}"/><rect x="-1" width="1" height="1" fill="${PAL[30]}"/><rect x="3" y="-1" width="1" height="1" fill="${PAL[59]}"/>`
  const wings = (dy) => `<path d="M-1 0h3v1h-3zM-2 ${dy}h1v1h-1zM2 ${dy}h1v1h-1z" fill="${PAL[60]}"/>`
  const gull = (gx, gy, k, sway, rise) => {
    const trip = [[0, 'transform:translate(0,0)']]
    for (let n = 1; n < 15; n++) {
      const part = n / 15
      const lift = Math.sin(Math.PI * part)
      const wheel = 9.42478 * part + k
      trip.push([HORN_AT + 0.3 + n * 0.5, `transform:translate(${Math.round(lift * sway * Math.sin(wheel))}px,${-Math.round(lift * (rise + 6 * Math.cos(wheel)))}px)`])
    }
    trip.push([HORN_AT + 7.8, 'transform:translate(0,0)'])
    css += frames(`pl-gull${gx}`, CYCLE, trip)
    return `<g transform="translate(${gx} ${top(gy)})"><g style="${play(`pl-gull${gx}`, CYCLE)}"><g style="${play('pl-perch', CYCLE)}">${sitting}</g><g opacity="0" style="${play('pl-aloft', CYCLE)}"><g style="${play('pl-turn-a', 0.8)}">${wings(-1)}</g><g opacity="0" style="${play('pl-turn-b', 0.8)}">${wings(1)}</g></g></g></g>`
  }
  css += frames('pl-perch', CYCLE, [[0, 'opacity:1'], [HORN_AT + 0.3, 'opacity:0'], [HORN_AT + 7.8, 'opacity:1']]) + frames('pl-aloft', CYCLE, [[0, 'opacity:0'], [HORN_AT + 0.3, 'opacity:1'], [HORN_AT + 7.8, 'opacity:0']])
  const gulls = gull(SIDE + 45, 26, 0.4, 15, 24) + gull(SIDE + 23, 25, 2.5, 13, 18) + gull(COLS - 44, 80, 4.4, 14, 20)

  // The seal's head, down asleep and up for a while after the horn, and the cat's tail and eyes.
  const SX = SIDE
  const seal =
    `<g style="${play('pl-asleep', CYCLE)}">${box(SX + 30, 29, 3, 2, PAL[56])}${box(SX + 29, 29, 1, 1, PAL[57])}</g>` +
    `<g opacity="0" style="${play('pl-awake', CYCLE)}">${box(SX + 32, 31, 2, 3, PAL[56])}${box(SX + 30, 34, 4, 2, PAL[56])}${box(SX + 29, 34, 1, 1, PAL[57])}${box(SX + 31, 35, 1, 1, PAL[35])}</g>`
  css += frames('pl-asleep', CYCLE, [[0, 'opacity:1'], [HORN_AT + 0.4, 'opacity:0'], [HORN_AT + 6.1, 'opacity:1']]) + frames('pl-awake', CYCLE, [[0, 'opacity:0'], [HORN_AT + 0.4, 'opacity:1'], [HORN_AT + 6.1, 'opacity:0']])
  const cat =
    box(COLS - 24, 60, 1, 4, PAL[64]) +
    box(COLS - 23, 60, 1, 1, PAL[64], ` style="${play('pl-turn-a', 2.8)}"`) +
    box(COLS - 25, 60, 1, 1, PAL[64], ` opacity="0" style="${play('pl-turn-b', 2.8)}"`) +
    `<g opacity="0" style="${play('pl-eyes', CYCLE)}">${box(COLS - 28, 67, 1, 1, PAL[55])}${box(COLS - 26, 67, 1, 1, PAL[55])}</g>`
  css += frames('pl-eyes', CYCLE, [[0, 'opacity:0'], [HORN_AT + 0.2, 'opacity:1'], [HORN_AT + 6.5, 'opacity:0']])

  // Smoke: four puffs, one after another, climbing from the chimney and off to the left.
  const puffAt = (age) => [COLS - 35 + Math.floor(1.3 * Math.sin(age * 7) - age * age * 9), top(86 + Math.floor(age * 18))]
  const climb = []
  for (let n = 0; n < 20; n++) climb.push([n * 0.4, `transform:translate(${puffAt(n / 20).join('px,')}px)`])
  css += frames('pl-climb', 8, climb) + frames('pl-puff-a', 8, [[0, 'opacity:1'], [2, 'opacity:0']]) + frames('pl-puff-b', 8, [[0, 'opacity:0'], [2, 'opacity:1'], [4.8, 'opacity:0']]) + frames('pl-puff-c', 8, [[0, 'opacity:0'], [4.8, 'opacity:1'], [6.8, 'opacity:.5']])
  let smoke = ''
  for (let k = 0; k < 4; k++) {
    smoke += `<g transform="translate(${puffAt(k / 4).join(' ')})" style="${play('pl-climb', 8, k * 2)}">` +
      `<path d="M0 -1h1v3h-1zM-1 0h3v1h-3z" fill="${PAL[47]}" style="${play('pl-puff-a', 8, k * 2)}"/>` +
      `<rect x="-1" y="-1" width="3" height="3" fill="${PAL[47]}" opacity="0" style="${play('pl-puff-b', 8, k * 2)}"/>` +
      `<path d="M-1 -2h3v5h-3zM-2 -1h5v3h-5z" fill="${PAL[65]}" opacity="0" style="${play('pl-puff-c', 8, k * 2)}"/></g>`
  }

  // Moths round the porch lamp, and fireflies over the bush, which glow and go dark.
  let fliers = ''
  for (let k = 0; k < 3; k++) {
    const at = (n) => [COLS - 36 + Math.round(3.6 * Math.sin((n / 10) * 6.2832 + k * 1.7)), top(67 + Math.round(2.6 * Math.sin((n / 10) * 12.5664 + k * 2.9)))]
    const round = []
    for (let n = 0; n < 10; n++) round.push([n * 0.4, `transform:translate(${at(n).join('px,')}px)`])
    css += frames(`pl-moth${k}`, 4, round)
    fliers += `<rect transform="translate(${at(k * 3).join(' ')})" width="1" height="1" fill="${PAL[44]}" style="${play(`pl-moth${k}`, 4, k * 1.2)}"/>`
  }
  for (let k = 0; k < 3; k++) {
    const at = (n) => [COLS - 5 + Math.round(3.2 * Math.sin((n / 16) * 6.2832 + k * 2.1)), top(67 + Math.round(5 * Math.sin((n / 16) * 12.5664 + k * 1.3)))]
    const roam = []
    for (let n = 0; n < 16; n++) roam.push([n * 0.8, `opacity:${Math.sin((n / 16) * 12.5664 + k * 2) > 0.1 ? 1 : 0};transform:translate(${at(n).join('px,')}px)`])
    css += frames(`pl-fly${k}`, 12.8, roam)
    fliers += `<rect transform="translate(${at(0).join(' ')})" width="1" height="1" fill="${PAL[55]}" style="${play(`pl-fly${k}`, 12.8)}"/>`
  }

  // The lamp: its own glow, and the flare at the horn, bright in a moment and then slowly down.
  const LX = COLS - LAMP_X + 0.5
  const LY = top(LAMP_Y) + 0.5
  const flare = [[0, 'opacity:0'], [HORN_AT, 'opacity:.6'], [HORN_AT + 0.3, 'opacity:1']]
  for (let n = 1; n < 9; n++) flare.push([HORN_AT + 0.3 + n * 0.5, `opacity:${f(1 - n / 9)}`])
  flare.push([HORN_AT + HORN + 0.3, 'opacity:0'])
  css += frames('pl-flare', CYCLE, flare)
  const lamp =
    `<circle cx="${LX}" cy="${LY}" r="5.5" fill="#ffd27a" fill-opacity=".2"/><circle cx="${LX}" cy="${LY}" r="3.4" fill="#ffd27a" fill-opacity=".22"/>` +
    `<g opacity="0" style="${play('pl-flare', CYCLE)}"><circle cx="${LX}" cy="${LY}" r="14.5" fill="#ffd27a" fill-opacity=".2"/><circle cx="${LX}" cy="${LY}" r="9.5" fill="#ffd27a" fill-opacity=".25"/><circle cx="${LX}" cy="${LY}" r="5" fill="#ffe9b0" fill-opacity=".4"/>${box(COLS - LAMP_X - 3, 135, 7, 10, '#fff', ' fill-opacity=".6"')}</g>`

  // The beam: two cones of light, one inside the other, turning a little at a time between the
  // sky and the sea. Behind the chat and under the sidebar a mask puts it out.
  const turn = []
  for (let n = 0; n < 50; n++) turn.push([n * 0.4, `transform:rotate(${f(360 - (194.8 + 15.47 * Math.sin((n / 50) * 6.2832 + 0.8)))}deg)`])
  css += frames('pl-beam', 20, turn)
  const cone = (near, far, id) => `<path d="M3 ${-near}L340 ${-far}V${far}L3 ${near}Z" fill="url(#${id})"/>`
  const beam =
    `<g mask="url(#plHush)"><g transform="translate(${LX} ${LY})"><g style="transform:rotate(154deg);${play('pl-beam', 20)}">${cone(2.6, 26, 'plBeam')}${cone(1.2, 11.5, 'plBeam')}</g></g></g>`

  return svgDoc({
    defs:
      glints(0) + glints(1) +
      `<clipPath id="plSea"><rect y="${top(SEA - 1)}" width="${COLS}" height="${SEA}"/></clipPath>` +
      `<linearGradient id="plBeam" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="340" y2="0"><stop offset="0" stop-color="#fff0bc" stop-opacity=".26"/><stop offset=".15" stop-color="#fff0bc" stop-opacity=".17"/><stop offset=".45" stop-color="#fff0bc" stop-opacity=".1"/><stop offset="1" stop-color="#fff0bc" stop-opacity=".06"/></linearGradient>` +
      `<linearGradient id="plFade"><stop offset=".1" stop-color="#fff" stop-opacity="0"/><stop offset=".18" stop-color="#fff"/><stop offset=".26" stop-color="#fff"/><stop offset=".41" stop-color="#fff" stop-opacity=".2"/><stop offset=".8" stop-color="#fff" stop-opacity=".2"/><stop offset=".875" stop-color="#fff"/></linearGradient>` +
      `<mask id="plHush" maskUnits="userSpaceOnUse" x="0" y="0" width="${COLS}" height="${ROWS}"><rect width="${COLS}" height="${ROWS}" fill="url(#plFade)"/></mask>` +
      `<radialGradient id="plCorners" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></radialGradient>` +
      `<linearGradient id="plCalm"><stop offset=".14" stop-color="#03050c" stop-opacity=".5"/><stop offset=".2" stop-color="#03050c" stop-opacity="0"/><stop offset=".26" stop-color="#03050c" stop-opacity="0"/><stop offset=".41" stop-color="#03050c" stop-opacity=".74"/><stop offset=".8" stop-color="#03050c" stop-opacity=".74"/><stop offset=".865" stop-color="#03050c" stop-opacity="0"/></linearGradient>`,
    css,
    body:
      `<rect width="${W}" height="${H}" fill="${PAL[1]}"/>` +
      `<g transform="scale(${f(cell * 10000) / 10000})">` +
      bars + runs(BACK.filter(([color]) => color === PAL[11])) + `<g opacity=".72">${runs(BACK.filter(([color]) => color !== PAL[11]))}</g>` + twinkles + shooting + clouds +
      sea + moonPath +
      `<g clip-path="url(#plSea)">${ring}</g>` +
      foam + runs(LAND) +
      boat + buoy + dinghy + gulls + seal + cat + smoke + fliers +
      lamp + beam +
      `</g>` +
      `<rect width="${W}" height="${H}" fill="url(#plCalm)"/>` +
      `<rect width="${W}" height="${H}" fill="url(#plCorners)"/>`,
  })
}
