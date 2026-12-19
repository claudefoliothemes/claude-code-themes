// A desk at night with a felt letter board on it: an oak frame, black felt, and a few words of
// encouragement in white letters that change every eighteen seconds, twelve sayings in all. Warm
// fairy lights hang along the ceiling and around the board, rain comes down past a window with the
// city behind it, a mug steams, and a candle burns. This picture is the theme on its own wherever
// shaders do not play; where they do, tools/shaders/letter-board-live.ts draws the same desk live.
// The letters and the sayings are the ones in tools/shaders/glyphs/board-text.mjs. Our own
// artwork, vector, on the shader's grid of 240 rows. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'
import { FONT_ROWS, SAYINGS } from './_board-text.mjs'

const U = H / 240
const COLS = W / U
const DESK = 38
const STAYS = 18
// Squares count from the left and up from the foot of the picture, as they do in the shader.
const X = (g) => f(g * U)
const Y = (g) => f(H - g * U)
const box = (x0, y0, x1, y1, fill, more = '') => `<rect x="${X(x0)}" y="${Y(y1)}" width="${f((x1 - x0) * U)}" height="${f((y1 - y0) * U)}" fill="${fill}"${more}/>`

// One saying as a single path, in squares, its lines centered on the felt.
const sayingPath = (lines) => {
  let d = ''
  const top = lines.length * 5 - 2
  lines.forEach((line, n) => {
    const left = -line.length * 3 + 0.5
    ;[...line].forEach((ch, i) => {
      if (ch === ' ') return
      FONT_ROWS[ch].forEach((bits, row) => {
        for (let col = 0; col < 5; col++) {
          if (!((bits >> (4 - col)) & 1)) continue
          let wide = 1
          while (col + wide < 5 && (bits >> (4 - col - wide)) & 1) wide++
          d += `M${f(left + i * 6 + col)} ${-top + n * 10 + row}h${wide}v1h-${wide}z`
          col += wide
        }
      })
    })
  })
  return d
}

export default function scene() {
  const rnd = rng(1811)
  const bx = Math.floor(COLS * 0.785), wx = Math.floor(COLS * 0.25)
  const share = 100 / SAYINGS.length
  let css = `@keyframes lb-say{0%{opacity:1}${f(share)}%,100%{opacity:0}}@keyframes lb-tw{0%,100%{opacity:1}50%{opacity:.5}}` +
    `@keyframes lb-rain{from{transform:translateY(0)}to{transform:translateY(${f(97 * U)}px)}}@keyframes lb-steam{0%,100%{opacity:.3}50%{opacity:.08}}`

  // The wall and the desk.
  let boards = ''
  for (let g = 0; g < COLS; g += 18) boards += box(g, DESK, g + 1, 240, '#1c1930')
  const room = `<rect width="${W}" height="${H}" fill="#241f3c"/>${boards}` +
    box(0, 0, COLS + 1, DESK, '#56341f') + box(0, DESK - 5, COLS + 1, DESK, '#86583a') + box(0, DESK - 1, COLS + 1, DESK, '#9c6b45') + box(0, DESK - 6, COLS + 1, DESK - 5, '#3d2415')

  // The window: the city at dusk, its lit panes, and rain.
  let city = '', panes = '', rain = ''
  for (let g = wx - 26; g < wx + 26; g += 9) {
    const wide = Math.min(9, wx + 26 - g), roof = 122 + Math.floor(46 * rnd())
    city += box(g, 107, g + wide, roof, '#0f0e22')
    for (let y = 110; y < roof - 3; y += 4) for (let x = g + 1; x < g + wide - 1; x += 2) if (rnd() > 0.7) panes += box(x, y, x + 1, y + 2, rnd() > 0.85 ? '#8cd9f2' : '#f7c76c')
  }
  for (let i = 0; i < 16; i++) {
    const secs = onTick(0.9 + rnd() * 0.7)
    rain += `<rect x="${X(wx - 25 + rnd() * 50)}" y="${f(Y(204) - 8 * U)}" width="${f(U * 0.7)}" height="${f(7 * U)}" style="animation:lb-rain ${secs}s steps(${Math.round(secs * 10)},end) -${onTick(rnd() * secs)}s infinite"/>`
  }
  const windowArt = box(wx - 29, 104, wx + 29, 207, '#8f8ca2') + box(wx - 26, 107, wx + 26, 204, 'url(#lb-dusk)') +
    box(wx - 26, 107, wx + 26, 150, '#241a3f', ' opacity=".55"') + city + panes +
    `<g fill="#a9b7dd" opacity=".5" clip-path="url(#lb-glass)">${rain}</g>` +
    box(wx - 1, 107, wx + 1, 204, '#8f8ca2') + box(wx - 26, 154, wx + 26, 156, '#8f8ca2') + box(wx - 32, 101, wx + 32, 104, '#a3a0b4') +
    box(wx + 12, 104, wx + 20, 110, '#a35a40') + box(wx + 11, 109, wx + 21, 111, '#b56a4c') + box(wx + 14, 111, wx + 18, 123, '#3f8257') + box(wx + 11, 115, wx + 14, 117, '#3f8257') + box(wx + 18, 113, wx + 21, 115, '#3f8257')

  // Books and a mug under it, with steam.
  const books = Math.floor(COLS * 0.185), mug = Math.floor(COLS * 0.3)
  const steam = (dx, delay) => `<path d="M${X(mug + dx)} ${Y(DESK + 12)}q${f(3 * U)} ${f(-5 * U)} 0 ${f(-10 * U)}t0 ${f(-10 * U)}" fill="none" stroke="#e9e6f2" stroke-width="${f(U)}" style="animation:lb-steam 3s steps(30,end) -${delay}s infinite"/>`
  const deskLeft = box(books - 15, DESK, books + 13, DESK + 5, '#2f6b72') + box(books - 13, DESK + 5, books + 14, DESK + 10, '#c08f3e') + box(books - 14, DESK + 10, books + 11, DESK + 15, '#a9525e') +
    box(mug + 5, DESK + 3, mug + 9, DESK + 9, '#bdb7ad') + box(mug + 5, DESK + 5, mug + 7, DESK + 7, '#241f3c') + box(mug - 5, DESK, mug + 6, DESK + 11, '#c9c3b8') + box(mug - 5, DESK + 4, mug + 6, DESK + 6, '#c26a58') +
    steam(-2, 0) + steam(2, 1.5)

  // The board, its sayings one after another, and the things beside and above it.
  let says = ''
  SAYINGS.forEach((lines, k) => {
    says += `<path d="${sayingPath(lines)}" style="animation:lb-say ${STAYS * SAYINGS.length}s steps(1,end) -${(SAYINGS.length - k) * STAYS}s infinite"/>`
  })
  const jar = bx + 52, pot = bx + 70
  const boardArt = box(bx - 38, DESK, bx + 45, DESK + 61, '#171429') + box(bx - 41, DESK, bx + 41, DESK + 58, '#b4854f') + box(bx - 41, DESK + 57, bx + 41, DESK + 58, '#d0a166') +
    box(bx - 38, DESK + 3, bx + 38, DESK + 55, '#131317') +
    `<g fill="#f7f2e6" transform="translate(${X(bx)} ${Y(DESK + 29)}) scale(${f(U)})">${says}</g>` +
    box(bx - 31, 126, bx - 29, 132, '#4a2c1b') + box(bx + 29, 126, bx + 31, 132, '#4a2c1b') + box(bx - 37, 132, bx + 37, 135, '#8a5d3a') +
    box(bx - 32, 135, bx - 28, 150, '#b2575a') + box(bx - 28, 135, bx - 25, 147, '#c9c3b8') + box(bx - 25, 135, bx - 20, 152, '#356a82') + box(bx - 20, 135, bx - 17, 148, '#c3933f') + box(bx - 17, 135, bx - 13, 150, '#6d5798') +
    `<circle cx="${X(bx + 2.5)}" cy="${Y(141)}" r="${f(6.3 * U)}" fill="#6aaea2"/><circle cx="${X(bx + 2.5)}" cy="${Y(141)}" r="${f(4.8 * U)}" fill="#d9d4ca"/>` + box(bx + 2, 141, bx + 3, 145, '#2a2636') + box(bx + 2, 141, bx + 5, 142, '#2a2636') +
    box(bx + 18, 135, bx + 28, 143, '#c9c3b8') + box(bx + 17, 143, bx + 30, 148, '#35785a') + box(bx + 28, 112, bx + 31, 143, '#35785a') + box(bx + 31, 120, bx + 34, 140, '#2c6a4e') +
    box(jar - 4, DESK, jar + 5, DESK + 9, '#b98346') + box(jar - 3, DESK + 1, jar + 4, DESK + 6, '#f2dca6') +
    `<rect x="${X(jar - 1)}" y="${Y(DESK + 10)}" width="${f(2 * U)}" height="${f(4 * U)}" fill="#ffd27a" style="animation:lb-tw 0.6s steps(1,end) infinite"/>` +
    `<circle cx="${X(jar + 0.5)}" cy="${Y(DESK + 7)}" r="${f(14 * U)}" fill="url(#lb-glow)" opacity=".5"/>` +
    box(pot - 6, DESK, pot + 6, DESK + 11, '#ad5f43') + box(pot - 8, DESK + 10, pot + 8, DESK + 12, '#c0714f') +
    [[pot - 7, DESK + 22, 5, 9], [pot + 6, DESK + 25, 5, 11], [pot, DESK + 31, 4, 13], [pot - 12, DESK + 31, 4, 7], [pot + 12, DESK + 34, 4, 7]].map(([lx, ly, wide, tall]) => `<ellipse cx="${X(lx)}" cy="${Y(ly)}" rx="${f(wide * U)}" ry="${f(tall * U)}" fill="#35785a"/>`).join('')

  // Photos on a cord.
  const cord = Math.floor(COLS * 0.905)
  const photo = (cx, top, sky) => box(cx - 7, top - 18, cx + 7, top, '#cfccc6') + box(cx - 5, top - 13, cx + 5, top - 2, sky) + box(cx - 5, top - 13, cx + 5, top - 9, '#3c3550', ' opacity=".5"') + box(cx - 1, top - 2, cx + 1, top + 2, '#b08a56')
  const photos = box(cord - 34, 182, cord + 34, 183, '#6f6a78') + photo(cord - 21, 182, '#d99a72') + photo(cord, 181, '#7fb4d0') + photo(cord + 21, 182, '#b294d8')

  // Fairy lights: along the ceiling, and over the board and down its sides.
  let wire = `M0 ${Y(232)}`, bulbs = ''
  const bulb = (gx, gy) => {
    const secs = onTick(1.6 + rnd() * 2.6)
    bulbs += `<g style="animation:lb-tw ${secs}s steps(2,end) -${onTick(rnd() * secs)}s infinite"><circle cx="${X(gx)}" cy="${Y(gy)}" r="${f(6 * U)}" fill="url(#lb-glow)"/><circle cx="${X(gx)}" cy="${Y(gy)}" r="${f(1.5 * U)}" fill="#fff0c2"/></g>`
  }
  for (let g = 0; g <= COLS; g += 66) wire += `Q${X(g + 33)} ${Y(210)} ${X(g + 66)} ${Y(232)}`
  for (let g = 5; g < COLS; g += 11) { const s = (g % 66) / 66; bulb(g, 230 - 11 * (1 - (2 * s - 1) ** 2)) }
  for (let g = bx - 40; g <= bx + 40; g += 10) bulb(g, DESK + 61)
  for (let g = DESK + 11; g < DESK + 58; g += 10) { bulb(bx - 44, g); bulb(bx + 44, g) }

  return svgDoc({
    defs:
      `<linearGradient id="lb-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14112f"/><stop offset="1" stop-color="#4f2c63"/></linearGradient>` +
      `<radialGradient id="lb-glow"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".7"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="lb-warm" cx=".785" cy=".72" r=".5"><stop offset="0" stop-color="#ffb866" stop-opacity=".2"/><stop offset="1" stop-color="#ffb866" stop-opacity="0"/></radialGradient>` +
      `<clipPath id="lb-glass"><rect x="${X(wx - 26)}" y="${Y(204)}" width="${f(52 * U)}" height="${f(97 * U)}"/></clipPath>`,
    css,
    body: room + windowArt + deskLeft + photos + boardArt + `<rect width="${W}" height="${H}" fill="url(#lb-warm)"/>` +
      `<path d="${wire}" fill="none" stroke="#15131f" stroke-width="${f(U * 0.8)}"/>` + bulbs,
  })
}
