// Digital Rain Daylight's picture for wherever its shader (tools/shaders/digital-rain-daylight.ts)
// does not play: Digital Rain V2's picture in light mode. The code falls as green ink on white
// paper at three distances into pale water, each stream nearly black at the front and thinning
// out behind, and the water shows it upside down. A pale veil lies behind the chat so dark text
// stays easy to read. The glyphs are the ones drawn by hand in tools/shaders/glyphs/rain-glyphs.mjs.
// Every stream moves on the shared 0.1 s tick.
import { H, W, f, onTick, svgDoc } from './_lib.mjs'
import { GLYPH_ROWS } from './_rain-glyphs.mjs'

let seed = 0
const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff)

const HORIZON = H * 0.64
// cell: height of a sign. ground: where this distance meets the water. Far to near.
const SHEETS = [
  { cell: 17, count: 17, pace: 6.6, light: 0.5 },
  { cell: 28, count: 11, pace: 5.8, light: 0.85 },
  { cell: 44, count: 7, pace: 5.2, light: 1 },
].map((s) => ({ ...s, cell: (s.cell * H) / 1000, ground: HORIZON + (0.345 * H * s.cell) / 80 }))

// A glyph as squares, 5 across and 7 down, read mirrored as the code in the film is: one run of
// ink is one rectangle.
const path = (rows) => {
  let d = ''
  rows.forEach((bits, y) => {
    for (let x = 0; x < 5; x++) {
      if (!((bits >> x) & 1)) continue
      let w = 1
      while (x + w < 5 && (bits >> (x + w)) & 1) w++
      d += `M${x} ${y}h${w}v1h-${w}z`
      x += w
    }
  })
  return d
}

export default function scene() {
  seed = 4127
  let css = '', streams = '', over = '', under = '', defs = ''
  GLYPH_ROWS.forEach((rows, i) => { defs += `<path id="v${i}" d="${path(rows)}"/>` })
  SHEETS.forEach(({ cell, count, pace, light, ground }, n) => {
    const step = cell / 9.6
    let a = '', b = ''
    for (let k = 0; k < count; k++) {
      const long = 9 + Math.floor(rnd() * (n ? 9 : 12)), id = `${n}-${k}`
      const x = ((k + 0.15 + rnd() * 0.7) / count) * W
      const odd = rnd() > 0.88
      let body = ''
      for (let i = 0; i < long; i++) {
        // The front glyph is the lowest one.
        const dim = i ? (1 - i / long) * (0.45 + 0.55 * rnd()) : 1
        body += `<use href="#v${Math.floor(rnd() * GLYPH_ROWS.length)}" y="${f(-i * 9.6)}" opacity="${f(dim)}"${i ? '' : ' fill="#0f3a2a"'}/>`
      }
      defs += `<g id="r${id}" fill="${odd ? '#7a55c8' : k % 3 ? '#128a55' : '#0f8a80'}">${body}</g>`
      const run = ground + long * cell
      const secs = onTick(run / (cell * pace * (0.8 + 0.5 * rnd())))
      css += `@keyframes f${id}{from{transform:translateY(${f(-cell)}px)}to{transform:translateY(${f(run)}px)}}`
      const move = `style="animation:f${id} ${secs}s steps(${Math.round(secs * 10)},end) -${onTick(rnd() * secs)}s infinite"`
      const one = `<g ${move}><use href="#r${id}" transform="translate(${f(x)} 0) scale(${f(step)})"/></g>`
      a += one
      b += one
    }
    defs += `<clipPath id="a${n}"><rect width="${W}" height="${f(ground)}"/></clipPath><clipPath id="b${n}"><rect width="${W}" height="${f(ground)}"/></clipPath>`
    over += `<g clip-path="url(#a${n})" opacity="${light}">${a}</g>`
    // The same streams turned over at this distance's waterline.
    under += `<g transform="translate(0 ${f(ground * 2)}) scale(1 -1)" opacity="${f(light * 0.34)}"><g clip-path="url(#b${n})">${b}</g></g>`
  })
  // Light on the water: level streaks, wider apart toward the foot of the picture.
  let path2 = ''
  for (let i = 0, y = HORIZON + 5; y < H; i++, y += 5 + i * 0.9) path2 += `<rect x="${f(W * 0.76 - 90 - i * 13 - rnd() * 60)}" y="${f(y)}" width="${f(180 + i * 26 + rnd() * 120)}" height="${f(1.2 + i * 0.12)}" opacity="${f(Math.max(0.05, 0.42 - i * 0.02))}"/>`
  return svgDoc({
    defs:
      `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef4f1"/><stop offset=".64" stop-color="#f7faf8"/><stop offset=".641" stop-color="#e6efea"/><stop offset="1" stop-color="#dfe9e4"/></linearGradient>` +
      `<radialGradient id="dawn" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="line" x1="0" x2="1"><stop offset="0" stop-color="#8fb8a8" stop-opacity="0"/><stop offset=".76" stop-color="#6fa08e" stop-opacity=".55"/><stop offset="1" stop-color="#8fb8a8" stop-opacity=".2"/></linearGradient>` +
      `<linearGradient id="veil"><stop offset=".1" stop-color="#f7faf8" stop-opacity=".5"/><stop offset=".2" stop-color="#f7faf8" stop-opacity="0"/><stop offset=".25" stop-color="#f7faf8" stop-opacity="0"/><stop offset=".34" stop-color="#f7faf8" stop-opacity=".84"/><stop offset=".83" stop-color="#f7faf8" stop-opacity=".84"/><stop offset=".9" stop-color="#f7faf8" stop-opacity="0"/></linearGradient>` + defs,
    css,
    body:
      `<rect width="${W}" height="${H}" fill="url(#sky)"/><ellipse cx="${f(W * 0.76)}" cy="${f(HORIZON)}" rx="${f(W * 0.36)}" ry="${f(H * 0.3)}" fill="url(#dawn)"/>` +
      `<g fill="#8fb8a8">${path2}</g><rect y="${f(HORIZON - 1)}" width="${W}" height="2" fill="url(#line)"/>` +
      under + over + `<rect width="${W}" height="${H}" fill="url(#veil)"/>`,
  })
}
