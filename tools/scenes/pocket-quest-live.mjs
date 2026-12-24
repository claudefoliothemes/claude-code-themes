// Pocket Quest Live's picture for wherever its shader (tools/shaders/pocket-quest-live.ts) does not
// play: one frame of the game in its four greens, with stars and castle windows that blink and coins
// that turn. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'
import { QUEST } from './_pocket-quest-grid.mjs'

export default function scene() {
  const rnd = rng(0x9a11)
  const cell = H / 128
  const [[ground], ...runs] = QUEST
  // The packed grid rounds its colors; these are the game's own greens.
  const GREENS = ['#09180f', '#214a2e', '#66993d', '#cce670']
  const all = [ground, ...runs.map(([color]) => color)].sort((a, b) => parseInt(a[1], 16) - parseInt(b[1], 16))
  const green = (color) => GREENS[all.indexOf(color)]
  const frame = runs.map(([color, d]) => `<path d="${d}" stroke="${green(color)}"/>`).join('')
  let stars = ''
  for (let i = 0; i < 26; i++) {
    const secs = onTick(1.8 + rnd() * 3)
    stars += `<rect x="${Math.floor(rnd() * 205)}" y="${Math.floor(rnd() * 26)}" width="1" height="1" style="animation:pq-star ${secs}s steps(1,end) -${onTick(rnd() * secs)}s infinite"/>`
  }
  return svgDoc({
    defs: `<pattern id="pq-mesh" width="${f(cell)}" height="${f(cell)}" patternUnits="userSpaceOnUse"><path d="M0 .6H${f(cell)}M.6 0V${f(cell)}" stroke="#020704" stroke-opacity=".2" stroke-width="1.2" fill="none"/></pattern>`,
    css: '@keyframes pq-star{0%,100%{opacity:.9}50%{opacity:.25}}',
    body: `<rect width="${W}" height="${H}" fill="${green(ground)}"/><g transform="scale(${f(cell * 10000) / 10000})"><g transform="translate(0 .5)" fill="none" stroke-width="1.04">${frame}</g><g fill="#66993d">${stars}</g></g><rect width="${W}" height="${H}" fill="url(#pq-mesh)"/>`,
  })
}
