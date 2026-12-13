// A wall of square tiles in the manner of a 1920s design-school poster: quarter discs, half
// discs, rings, diagonals, and grids of dots, each in two flat colors out of five on charcoal.
// This picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/bauhaus-live.ts draws the same wall live and lets the pointer spin the tiles.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

// Cream, brick red, mustard, blue, black.
const INK = ['#e6d6b8', '#c23826', '#e0a329', '#1f4d8f', '#09090b']
const ROWS = 6
const T = H / ROWS
const h = T / 2

// Each shape is drawn about the middle of its tile, in the color it is given.
const shape = (kind, fg, bg) => {
  const corner = (r) => `M${f(-h + r)} ${-h}A${f(r)} ${f(r)} 0 0 1 ${-h} ${f(-h + r)}`
  if (kind < 2) return `<path d="M${-h} ${-h}L${h} ${-h}A${T} ${T} 0 0 1 ${-h} ${h}z" fill="${fg}"/>`
  if (kind === 2) return `<path d="M${-h} ${-h}A${h} ${h} 0 0 0 ${h} ${-h}z" fill="${fg}"/>`
  if (kind === 3) return `<circle r="${f(T * 0.37)}" fill="${fg}"/><circle r="${f(T * 0.12)}" fill="${bg}"/>`
  if (kind === 4) return `<path d="M${-h} ${-h}L0 ${-h}A${h} ${h} 0 0 1 ${-h} 0zM${h} ${h}L0 ${h}A${h} ${h} 0 0 1 ${h} 0z" fill="${fg}"/>`
  if (kind === 5) return `<path d="M${-h} ${-h}L${h} ${-h}L${-h} ${h}z" fill="${fg}"/>`
  if (kind === 6) return `<path d="${corner(T / 12)}${corner((T * 5) / 12)}${corner((T * 9) / 12)}" fill="none" stroke="${fg}" stroke-width="${f(T / 6)}"/>`
  if (kind === 7) return `<rect x="${-h}" y="${-h}" width="${f(T)}" height="${f(h)}" fill="${fg}"/>`
  if (kind === 8) { let dots = ''; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) dots += `<circle cx="${f((i * T) / 3)}" cy="${f((j * T) / 3)}" r="${f(T * 0.1)}"/>`; return `<g fill="${fg}">${dots}</g>` }
  return `<circle r="${f(h)}" fill="${fg}"/>`
}

export default function scene() {
  const rnd = rng(0x0ba05)
  const cols = Math.ceil(W / T)
  let tiles = '', joints = ''
  for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < cols; cx++) {
    const kind = Math.floor(rnd() * 10), fgAt = Math.floor(rnd() * 5), bgAt = (fgAt + 1 + Math.floor(rnd() * 4)) % 5
    const turned = Math.floor(rnd() * 4) * 90, plain = rnd() > 0.84, turns = rnd() > 0.3
    const x = f(cx * T), y = f(cy * T)
    if (plain) { tiles += `<rect x="${x}" y="${y}" width="${f(T)}" height="${f(T)}" fill="#16161a"/>`; continue }
    // A tile that turns goes a quarter at a time, on the tick.
    const each = onTick(9 + rnd() * 15)
    const spin = turns ? ` style="animation:b-turn ${f(each * 4)}s steps(4,end) -${f(Math.floor(rnd() * each * 10) / 10)}s infinite"` : ''
    tiles += `<rect x="${x}" y="${y}" width="${f(T)}" height="${f(T)}" fill="${INK[bgAt]}"/><g transform="translate(${f(cx * T + h)} ${f(cy * T + h)}) rotate(${turned})"><g${spin}>${shape(kind, INK[fgAt], INK[bgAt])}</g></g>`
  }
  for (let cx = 0; cx <= cols; cx++) joints += `M${f(cx * T)} 0V${H}`
  for (let cy = 0; cy <= ROWS; cy++) joints += `M0 ${f(cy * T)}H${W}`
  return svgDoc({
    css: '@keyframes b-turn{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}',
    body: `<rect width="${W}" height="${H}" fill="#16161a"/>${tiles}<path d="${joints}" stroke="#0d0d10" stroke-width="5" fill="none"/>`,
  })
}
