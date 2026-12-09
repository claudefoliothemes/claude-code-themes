// A ring of standing stones on a northern moor at night, each cut with a column of runes that
// glow blue-green, under a full moon and stars, with far mountains and mist along the ground.
// This picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/rune-stones-live.ts draws the same moor live, with runes that flare near the
// pointer.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

// The same eight runes as the shader, as strokes in a box one wide and two tall.
const RUNES = [
  [[-0.2, -1, -0.2, 1], [-0.2, 0.2, 0.4, 0.9], [-0.2, -0.3, 0.4, 0.4]],
  [[-0.3, -1, -0.3, 1], [-0.3, 1, 0.3, 0.4], [0.3, 0.4, 0.3, -1]],
  [[-0.2, -1, -0.2, 1], [-0.2, 0.5, 0.3, 0], [0.3, 0, -0.2, -0.5]],
  [[-0.2, -1, -0.2, 1], [-0.2, 1, 0.35, 0.4], [-0.2, 0.4, 0.35, -0.2]],
  [[-0.25, -1, -0.25, 1], [-0.25, 1, 0.3, 0.5], [0.3, 0.5, -0.25, 0], [-0.25, 0, 0.3, -1]],
  [[-0.4, -0.8, 0.4, 0.8], [-0.4, 0.8, 0.4, -0.8]],
  [[0, -1, 0, 1], [0, 1, -0.4, 0.45], [0, 1, 0.4, 0.45]],
  [[0, -1, 0, 1], [0, 0.1, -0.4, 0.9], [0, 0.1, 0.4, 0.9]],
]

export default function scene() {
  const rnd = rng(0x7a3e)
  let peaks = `M0 ${H}V600`
  for (let x = 0; x <= W; x += 20) peaks += `L${x} ${f(600 - 90 * Math.abs(Math.sin(x * 0.0031 + 1.2)) - 40 * Math.sin(x * 0.0083))}`
  peaks += `V${H}z`
  let stars = ''
  for (let i = 0; i < 70; i++) stars += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * 560)}" r="${f(0.8 + rnd() * 1.4)}"/>`
  // A stone standing on a base line, with a column of runes; y grows downward here.
  const stone = (cx, base, tall, girth, count) => {
    let left = '', right = ''
    for (let y = 0; y <= tall; y += 20) { const half = girth * (1 - 0.22 * y / tall) + 5 * Math.sin(y * 0.03 + cx); left += `L${f(cx - half)} ${f(base - y)}`; right = `L${f(cx + half + 3 * Math.sin(y * 0.08))} ${f(base - y)}` + right }
    let runes = ''
    const each = (tall * 0.82) / count, big = Math.min(girth * 0.48, each * 0.36)
    for (let i = 0; i < count; i++) {
      const cy = base - tall * 0.1 - (i + 0.5) * each
      for (const [ax, ay, bx, by] of RUNES[Math.floor(rnd() * 8)]) runes += `M${f(cx + ax * big)} ${f(cy - ay * big)}L${f(cx + bx * big)} ${f(cy - by * big)}`
    }
    return `<path d="M${f(cx - girth)} ${base}${left}${right}z" fill="url(#r-stone)"/><path d="${runes}" fill="none" stroke="#48f2e6" stroke-width="${f(Math.max(9, big * 0.42))}" stroke-linecap="round" stroke-opacity=".22"/><path d="${runes}" fill="none" stroke="#48f2e6" stroke-width="${f(Math.max(3, big * 0.14))}" stroke-linecap="round"/>`
  }

  return svgDoc({
    defs:
      `<linearGradient id="r-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#040817"/><stop offset="1" stop-color="#0d212b"/></linearGradient>` +
      `<linearGradient id="r-stone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0f141b"/><stop offset="1" stop-color="#3a4450"/></linearGradient>`,
    css: `@keyframes r-pulse{0%{opacity:.55}100%{opacity:1}}@keyframes r-mist{0%{transform:translate(0,0)}100%{transform:translate(80px,0)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#r-sky)"/><g fill="#dfeaff" fill-opacity=".8">${stars}</g>` +
      `<circle cx="1056" cy="210" r="65" fill="#e6f2ec"/><circle cx="1056" cy="210" r="120" fill="#bfe6e0" fill-opacity=".08"/>` +
      `<path d="${peaks}" fill="#09131d"/><rect y="700" width="${W}" height="300" fill="#050d10"/>` +
      `<g style="animation:r-pulse 2.8s steps(28,end) infinite alternate">${stone(672, 780, 300, 42, 3)}${stone(896, 760, 240, 36, 2)}${stone(1120, 790, 340, 46, 3)}${stone(392, 870, 640, 76, 5)}${stone(1440, 890, 720, 86, 6)}</g>` +
      `<g style="animation:r-mist 24s steps(240,end) infinite alternate"><ellipse cx="700" cy="820" rx="760" ry="60" fill="#7fb7bd" fill-opacity=".16"/><ellipse cx="1200" cy="880" rx="560" ry="46" fill="#7fb7bd" fill-opacity=".12"/></g>` +
      `<rect y="940" width="${W}" height="60" fill="#02080a"/>`,
  })
}
