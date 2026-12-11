// The front of a Nordic winter sweater: bands of snowflakes on deep red, pines on midnight blue,
// reindeer on forest green, and hearts, with zigzag borders between, every stitch a little V.
// This picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/knit-sweater-live.ts knits the same pattern live, with falling snow.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, svgDoc } from './_lib.mjs'

const SW = 13, SH = 11, PERIOD = 68
const DEER = ['.........#.#..', '.........#.#..', '..........###.', '..........####', '.........###..', '.#########....', '##########....', '##########....', '.########.....', '.#.#...#.#....', '.#.#...#.#....', '.#.#...#.#....', '.#.#...#.#....']
const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']
const wrap = (a, n) => a - Math.floor(a / n) * n
const GROUND = { flakes: '#80121a', pines: '#121733', deer: '#0d3324', hearts: '#80121a', border: '#121733' }

// What stitch (col, line) is: its band, and the color of the picture on it, if any.
const stitch = (col, line) => {
  const row = wrap(line, PERIOD)
  if (row >= 3 && row < 20) {
    const a = Math.abs(wrap(col, 18) - 9), b = Math.abs(row - 3 - 8)
    const on = (a === 0 && b <= 7) || (b === 0 && a <= 7) || (a === b && a <= 5) || a + b <= 2 || (a + b === 7 && Math.min(a, b) >= 1 && Math.min(a, b) <= 2)
    return ['flakes', on ? '#e6d9bd' : null]
  }
  if (row >= 23 && row < 39) {
    const c = Math.abs(wrap(col, 12) - 6), j = row - 24, tier = Math.floor(j / 4)
    if (row === 23 && c === 0) return ['pines', '#ffcc4d']
    if (j >= 0 && j <= 10 && c <= j - tier * 4 + tier) return ['pines', '#247a4d']
    if (j >= 11 && j <= 13 && c === 0) return ['pines', '#5c381f']
    return ['pines', null]
  }
  if (row >= 42 && row < 57) {
    const d = row - 43, dc = wrap(col, 18), c = wrap(Math.floor(col / 18), 2) ? 15 - dc : dc - 2
    return ['deer', d >= 0 && d < 13 && c >= 0 && c < 14 && DEER[d][c] === '#' ? '#e6d9bd' : null]
  }
  if (row >= 60) {
    const d = row - 61, c = wrap(col, 9) - 1
    return ['hearts', d >= 0 && d < 6 && c >= 0 && c < 7 && HEART[d][c] === '#' ? '#e6d9bd' : null]
  }
  const down = row < 3 ? row : row < 23 ? row - 20 : row < 42 ? row - 39 : row - 57
  const on = down === 0 ? wrap(col, 4) === 0 : down === 1 ? wrap(col, 2) === 1 : wrap(col, 4) === 2
  return ['border', on ? '#dba342' : null]
}

export default function scene() {
  const cols = Math.ceil(W / SW), lines = Math.ceil(H / SH)
  // Bands of ground color first, then each picture color as one path of runs of stitches.
  let bands = ''
  const inks = new Map()
  for (let line = 0; line < lines; line++) {
    bands += `<rect y="${line * SH}" width="${W}" height="${SH}" fill="${GROUND[stitch(0, line)[0]]}"/>`
    let from = 0, ink = null
    for (let col = 0; col <= cols; col++) {
      const now = col < cols ? stitch(col, line)[1] : null
      if (now !== ink) {
        if (ink) inks.set(ink, (inks.get(ink) ?? '') + `M${from * SW} ${line * SH}h${(col - from) * SW}v${SH}h-${(col - from) * SW}z`)
        from = col; ink = now
      }
    }
  }
  let pictures = ''
  for (const [fill, d] of inks) pictures += `<path fill="${fill}" d="${d}"${fill === '#ffcc4d' ? ' style="animation:k-glint 2.4s steps(24,end) infinite alternate"' : ''}/>`
  return svgDoc({
    // One stitch: the dark gaps beside and between the two strands of its V.
    defs: `<pattern id="k-stitch" width="${SW}" height="${SH}" patternUnits="userSpaceOnUse"><path d="M6.5 0L4.6 ${SH}h3.8zM0 0L1.9 0L0 5zM${SW} 0L${SW - 1.9} 0L${SW} 5z" fill="#000" fill-opacity=".5"/><path d="M0 ${SH}h${SW}" stroke="#000" stroke-opacity=".25"/></pattern>`,
    css: `@keyframes k-glint{0%{opacity:.5}100%{opacity:1}}`,
    body: `${bands}${pictures}<rect width="${W}" height="${H}" fill="url(#k-stitch)"/>`,
  })
}
