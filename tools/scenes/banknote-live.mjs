// Banknote Live's picture for wherever its shader (tools/shaders/banknote-live.ts) does not play: the
// same lace, drawn as plain lines from the same sums. Each ring of a rosette is one slice of its
// waves, set round the middle as many times as the ring has petals, so the file stays small. The
// rosettes turn by one petal and start again, which looks like turning for good, a band of sheen
// crosses the sheet, and the foil strip changes color. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, svgDoc } from './_lib.mjs'

const TAU = Math.PI * 2
const X = (x) => f(928 + x * 1000), Y = (y) => f(1000 - y * 1000)
const f1 = (n) => +n.toFixed(1)
// A run of points as a path, each step counted from the last.
const line = (pts) => {
  let x = f1(pts[0][0]), y = f1(pts[0][1]), d = `M${x} ${y}l`
  d += pts.slice(1).map(([px, py]) => { const dx = f1(px - x), dy = f1(py - y); x = f1(x + dx); y = f1(y + dy); return `${dx} ${dy}` }).join(' ')
  return d.replace(/ -/g, '-')
}
// One slice of a ring of lace: `many` waves, each r = mid + lobe cos(lobes a) + swing sin(waves a + its own phase),
// over one part in `copies` of the way round. Sizes are in window heights; the path is in points.
const slice = ({ mid, lobe = 0, lobes = 1, swing, waves, many, copies, per = 12 }) => {
  const n = Math.round((waves / copies) * per)
  let d = ''
  for (let k = 0; k < many; k++) {
    d += line(Array.from({ length: n + 1 }, (_, i) => {
      const a = ((i / n) * TAU) / copies, r = 1000 * (mid + lobe * Math.cos(lobes * a) + swing * Math.sin(waves * a + (k / many) * TAU))
      return [r * Math.cos(a), -r * Math.sin(a)]
    }))
  }
  return d
}
const GOLD = '#d3a03e', PALE = '#ecc874', GREEN = '#69bd8c'

export default function scene() {
  let defs = '', id = 0
  const turns = new Set()
  // A ring, set round its middle; `turn` is how many seconds it takes to turn by one slice, and its sign the way.
  const ring = (spec, ink, turn = 0, wide = 1.6) => {
    const name = `bn${id++}`
    defs += `<path id="${name}" d="${slice(spec)}"/>`
    const uses = Array.from({ length: spec.copies }, (_, j) => `<use href="#${name}"${j ? ` transform="rotate(${f((j * 360) / spec.copies)})"` : ''}/>`).join('')
    const by = Math.round((360 / spec.copies) * Math.sign(turn))
    if (turn) turns.add(by)
    const secs = onTick(Math.abs(turn))
    return `<g fill="none" stroke="${ink}" stroke-width="${wide}"${turn ? ` style="animation:bn-t${by < 0 ? 'm' : ''}${Math.abs(by)} ${secs}s steps(${Math.round(secs / 0.2)},end) infinite"` : ''}>${uses}</g>`
  }
  const rims = (a, b, ink = PALE) => `<circle r="${a}" fill="none" stroke="${ink}" stroke-width="2"/><circle r="${b}" fill="none" stroke="${ink}" stroke-width="2"/>`
  const at = (x, y, inner) => `<g transform="translate(${X(x)} ${Y(y)})">${inner}</g>`

  // Behind the chat: the very large one, faint, and still.
  const back = at(0, 0.52, `<g opacity=".5">${ring({ mid: 0.2, lobe: 0.03, lobes: 10, swing: 0.072, waves: 20, many: 14, copies: 10, per: 13 }, GOLD, 0, 1.5)}${rims(372, 377, GOLD)}</g><g opacity=".4">${ring({ mid: 0.33, swing: 0.03, waves: 36, many: 6, copies: 12 }, GREEN, 0, 1.5)}${ring({ mid: 0.07, lobe: 0.01, lobes: 5, swing: 0.04, waves: 10, many: 9, copies: 5, per: 16 }, GREEN, 0, 1.5)}</g>`)

  // Left: the large rosette of six petals, and a smaller one under it.
  const leftLarge = at(-0.532, 0.63, rims(131.5, 136.3) + ring({ mid: 0.1225, swing: 0.0055, waves: 60, many: 2, copies: 10, per: 8 }, GOLD) + ring({ mid: 0.084, lobe: 0.012, lobes: 6, swing: 0.027, waves: 12, many: 8, copies: 6, per: 16 }, GOLD, 42) + ring({ mid: 0.044, lobe: 0.004, lobes: 6, swing: 0.02, waves: 6, many: 7, copies: 6, per: 16 }, GREEN, -50) + ring({ mid: 0.013, swing: 0.007, waves: 8, many: 2, copies: 4 }, PALE))
  const leftSmall = at(-0.532, 0.315, rims(88, 92.8) + ring({ mid: 0.0785, swing: 0.0055, waves: 40, many: 2, copies: 10, per: 8 }, GREEN) + ring({ mid: 0.05, lobe: 0.008, lobes: 5, swing: 0.02, waves: 10, many: 6, copies: 5, per: 16 }, GOLD, -42) + ring({ mid: 0.02, swing: 0.012, waves: 5, many: 5, copies: 5 }, GREEN, 48))
  // Right: a rosette of eight petals, and the eight-point star in its ring of rays.
  const rightLarge = at(0.505, 0.635, rims(113.5, 118.3) + ring({ mid: 0.105, swing: 0.005, waves: 48, many: 2, copies: 8, per: 8 }, GOLD) + ring({ mid: 0.07, lobe: 0.014, lobes: 8, swing: 0.022, waves: 16, many: 7, copies: 8, per: 16 }, GOLD, -36) + ring({ mid: 0.04, swing: 0.024, waves: 7, many: 9, copies: 7, per: 16 }, GREEN, 40) + ring({ mid: 0.011, swing: 0.006, waves: 7, many: 2, copies: 7, per: 8 }, PALE))
  const points = (h) => Array.from({ length: 16 }, (_, i) => { const a = (i * TAU) / 16 + TAU / 8, r = i % 2 ? h / Math.cos(TAU / 16) : h * Math.SQRT2; return `${f1(r * Math.cos(a))} ${f1(r * Math.sin(a))}` }).join(' ')
  let rays = ''
  for (let i = 0; i < 96; i++) { const a = ((i + 0.5) / 96) * TAU; rays += `M${f1(62 * Math.cos(a))} ${f1(62 * Math.sin(a))}L${f1(85.5 * Math.cos(a))} ${f1(85.5 * Math.sin(a))}` }
  turns.add(45)
  const star = at(0.505, 0.325, rims(98.5, 103.3) + ring({ mid: 0.0912, swing: 0.0042, waves: 44, many: 2, copies: 11, per: 8 }, GREEN) + `<g style="animation:bn-t45 ${onTick(32)}s steps(160,end) infinite"><path d="${rays}" stroke="${GREEN}" stroke-width="1.3" opacity=".75"/><polygon points="${points(60)}" fill="#07130e" stroke="${PALE}" stroke-width="2"/><polygon points="${points(53.5)}" fill="none" stroke="${GOLD}" stroke-width="1.6"/><polygon points="${points(48)}" fill="none" stroke="${GREEN}" stroke-width="1.6"/></g>` + ring({ mid: 0.03, lobe: 0.003, lobes: 8, swing: 0.015, waves: 8, many: 6, copies: 8, per: 14 }, GOLD, -38))

  // Small four-point stars between two dots, above, between, and below the rosettes.
  const spark = (x, y) => `<path transform="translate(${X(x)} ${Y(y)})" d="M0 -17Q0 0 17 0Q0 0 0 17Q0 0 -17 0Q0 0 0 -17zM-40 -3.2a3.2 3.2 0 1 0 .1 0zM40 -3.2a3.2 3.2 0 1 0 .1 0z"/>`
  const sparks = `<g fill="${PALE}">${[[-0.532, 0.816], [-0.532, 0.451], [-0.532, 0.173], [0.505, 0.803], [0.505, 0.4725], [0.505, 0.172]].map(([x, y]) => spark(x, y)).join('')}</g>`

  // The frame, with one small rosette set in each corner.
  const corner = `<circle r="37.5" fill="none" stroke="${PALE}" stroke-width="2"/>` + ring({ mid: 0.022, swing: 0.011, waves: 8, many: 4, copies: 8, per: 14 }, GOLD) + ring({ mid: 0.006, swing: 0.003, waves: 6, many: 1, copies: 6, per: 8 }, GREEN)
  defs += `<g id="bnK">${corner}</g>`
  const frame = `<rect x="14" y="14" width="${W - 28}" height="${H - 28}" fill="none" stroke="${PALE}" stroke-width="2"/><rect x="18.5" y="18.5" width="${W - 37}" height="${H - 37}" fill="none" stroke="${GOLD}" stroke-width="1.6"/>` + [[60, 75], [W - 60, 75], [60, H - 75], [W - 60, H - 75]].map(([x, y]) => `<use href="#bnK" x="${x}" y="${y}"/>`).join('')

  // The ribbons: each weave is one wave's length of its lines, laid end to end as a pattern.
  const weave = (name, long, swing, many, ink) => {
    let d = ''
    for (let k = 0; k < many; k++) d += line(Array.from({ length: 15 }, (_, i) => { const x = ((i - 1) / 12) * long; return [x, 30 - swing * Math.sin((x / long) * TAU + (k / many) * TAU)] }))
    return `<pattern id="${name}" width="${long}" height="60" patternUnits="userSpaceOnUse"><path d="${d}" fill="none" stroke="${ink}" stroke-width="1.6"/></pattern>`
  }
  defs += weave('bnA', 120, 26, 6, GOLD) + weave('bnB', 75, 16, 4, GREEN)
  defs += `<g id="bnR"><g transform="translate(0 -30)"><rect x="108" width="${W - 216}" height="60" fill="url(#bnA)"/><rect x="108" width="${W - 216}" height="60" fill="url(#bnB)"/></g><path d="M108 -36.5H${W - 108}M108 36.5H${W - 108}" stroke="${GOLD}" stroke-width="1.6"/><path d="M108 -32.5H${W - 108}M108 32.5H${W - 108}M108 -36.5V36.5M${W - 108} -36.5V36.5" stroke="${PALE}" stroke-width="2"/><path d="M110 -48.5H${W - 108}" stroke="${GOLD}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="0 6.8"/></g>`
  const ribbons = `<use href="#bnR" y="${H - 75}"/><use href="#bnR" transform="translate(0 75) scale(1 -1)"/>`

  // The foil strip: three colors along its length, a second set over them that comes and goes, and diamonds.
  let diamonds = ''
  for (let i = 2; i < 13; i++) diamonds += `M${W - 34} ${f1((i + 0.5) * (H / 15) - 17.4)}l8.5 17.4l-8.5 17.4l-8.5-17.4z`
  const stops = (a, b, c) => `<stop offset="0" stop-color="${a}"/><stop offset=".33" stop-color="${b}"/><stop offset=".67" stop-color="${c}"/><stop offset="1" stop-color="${a}"/>`
  defs += `<linearGradient id="bnF1" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="588" spreadMethod="repeat">${stops('#2f9a62', '#c79a3a', '#7d58c4')}</linearGradient><linearGradient id="bnF2" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="588" spreadMethod="repeat">${stops('#c79a3a', '#7d58c4', '#2f9a62')}</linearGradient>`
  const foil = `<rect x="${W - 46}" y="125" width="24" height="${H - 250}" fill="url(#bnF1)"/><rect x="${W - 46}" y="125" width="24" height="${H - 250}" fill="url(#bnF2)" style="animation:bn-foil ${onTick(9)}s steps(45,end) infinite"/><path d="${diamonds}" fill="#fff" opacity=".28"/><path d="M${W - 45} 125V${H - 125}M${W - 23} 125V${H - 125}M${W - 46} 125h24M${W - 46} ${H - 125}h24" stroke="#f4e3a8" stroke-width="1.6" opacity=".8"/>`

  // The paper's own tint of fine wavy lines, the sheen, and the dimming behind the chat.
  defs += `<pattern id="bnP" width="136" height="6" patternUnits="userSpaceOnUse"><path d="${line(Array.from({ length: 15 }, (_, i) => { const x = ((i - 1) / 12) * 136; return [x, 3 - 3.5 * Math.sin((x / 136) * TAU)] }))}" fill="none" stroke="#0f3323" stroke-width="1.3"/></pattern>`
  defs += `<linearGradient id="bnS"><stop offset="0" stop-color="#ffe9b0" stop-opacity="0"/><stop offset=".5" stop-color="#ffe9b0" stop-opacity=".13"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></linearGradient>`
  defs += `<linearGradient id="bnC"><stop offset=".26" stop-color="#020604" stop-opacity="0"/><stop offset=".41" stop-color="#020604" stop-opacity=".62"/><stop offset=".76" stop-color="#020604" stop-opacity=".62"/><stop offset=".9" stop-color="#020604" stop-opacity="0"/></linearGradient><radialGradient id="bnE" r=".75"><stop offset=".45" stop-color="#020604" stop-opacity="0"/><stop offset="1" stop-color="#020604" stop-opacity=".5"/></radialGradient>`
  const sheen = `<g transform="rotate(-37 800 500)"><rect x="-420" y="-400" width="260" height="1800" fill="url(#bnS)" style="animation:bn-sheen ${onTick(11)}s steps(55,end) infinite"/></g>`

  const css = [...turns].map((by) => `@keyframes bn-t${by < 0 ? 'm' : ''}${Math.abs(by)}{to{transform:rotate(${by}deg)}}`).join('') + `@keyframes bn-foil{0%,100%{opacity:0}50%{opacity:1}}@keyframes bn-sheen{to{transform:translateX(2500px)}}`
  return svgDoc({
    defs, css,
    body: `<rect width="${W}" height="${H}" fill="#07130e"/><rect width="${W}" height="${H}" fill="url(#bnP)"/>${back}${frame}${ribbons}${leftLarge}${leftSmall}${rightLarge}${star}${sparks}${foil}${sheen}<rect width="${W}" height="${H}" fill="url(#bnE)"/><rect width="${W}" height="${H}" fill="url(#bnC)"/>`,
  })
}
