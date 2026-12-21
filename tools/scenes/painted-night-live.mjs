// A night sky in thick oil paint, in the manner of the post-impressionists: short strokes of blue
// turning in great swirls around stars in rings of yellow and a crescent moon in a wide halo, over
// blue hills, a sleeping village with a steeple, a field, and a tall dark cypress. This picture is
// the theme on its own wherever shaders do not play; where they do,
// tools/shaders/painted-night-live.ts paints the same night live, with strokes that move along the
// swirls and a pointer that stirs them. Our own artwork, vector. Every change lands on the shared
// 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

// The same swirls as the shader's, in shares of the height: where, how far, and how much turn.
const EDDIES = [
  { at: 0.46, up: 0.66, reach: 0.24, turn: 2.5 },
  { at: 0.66, up: 0.55, reach: 0.17, turn: -2.1 },
  { at: 0.3, up: 0.82, reach: 0.14, turn: 1.9 },
]
const WIDE = W / H
const BLUES = ['#0d1a4d', '#17388a', '#336bc2', '#85b3e6', '#e0e0b3']

export default function scene() {
  const rnd = rng(0x9a17)
  // From a place in the rows of strokes to the place on the canvas where that stroke lands: the
  // shader's twist, undone, last swirl first.
  const untwist = (X, Y) => {
    let x = X, y = Y
    for (const e of [...EDDIES].reverse()) {
      const dx = x - e.at * WIDE, dy = y - e.up
      const a = -e.turn * Math.exp(-(dx * dx + dy * dy) / (e.reach * e.reach))
      x = e.at * WIDE + dx * Math.cos(a) - dy * Math.sin(a)
      y = e.up + dx * Math.sin(a) + dy * Math.cos(a)
    }
    y -= 0.04 * Math.sin(x * 3.3 + 0.8) + 0.014 * Math.sin(x * 9.1 + y * 6)
    return [x * H, (1 - y) * H]
  }
  const core = (x, y) => Math.max(...EDDIES.map((e) => Math.exp(-((x - e.at * WIDE) ** 2 + (y - e.up) ** 2) / (e.reach * e.reach))))

  // The lights: the moon and six stars, in shares of the width and height, each with its reach.
  const MOON = { x: 0.86 * WIDE, y: 0.8, reach: 0.2 }
  const STARS = [[0.07, 0.75, 0.055], [0.37, 0.84, 0.075], [0.53, 0.79, 0.06], [0.35, 0.44, 0.08], [0.57, 0.55, 0.055], [0.74, 0.93, 0.05]].map(([x, y, reach]) => ({ x: x * WIDE, y, reach }))
  const lit = (x, y) => Math.max(Math.max(1 - Math.hypot(x - MOON.x, y - MOON.y) / MOON.reach, 0) * 0.5, ...STARS.map((s) => Math.max(1 - Math.hypot(x - s.x, y - s.y) / s.reach, 0) * 0.4))

  // The sky: fifty rows of dabs, each bent through the swirls, in five blues.
  const sky = BLUES.map(() => '')
  for (let row = 14; row < 56; row++) {
    for (let k = -3; k < 16; k++) {
      const from = (k + rnd() * 0.3 + 0.08) / 8.5, long = (0.42 + 0.46 * rnd()) / 8.5, Y = (row + 0.5) / 50
      const mid = untwist(from + long / 2, Y)
      if (mid[1] > H * 0.74 || mid[1] < -20 || mid[0] < -30 || mid[0] > W + 30) { rnd(); continue }
      const [cx, cy] = [mid[0] / H, 1 - mid[1] / H]
      const bright = Math.min(rnd() * 0.72 + core(cx, cy) * 0.42 + lit(cx, cy), 1)
      const tone = bright < 0.3 ? 0 : bright < 0.52 ? 1 : bright < 0.72 ? 2 : bright < 0.9 ? 3 : 4
      const [a, b, c] = [untwist(from, Y), mid, untwist(from + long, Y)]
      sky[tone] += `M${f(a[0])} ${f(a[1])}Q${f(2 * b[0] - (a[0] + c[0]) / 2)} ${f(2 * b[1] - (a[1] + c[1]) / 2)} ${f(c[0])} ${f(c[1])}`
    }
  }

  // A light's halo: rings of short dabs, yellow at the heart and green further out.
  let css = '@keyframes pn-glow{0%,100%{opacity:1}50%{opacity:.72}}@keyframes pn-lamp{0%,100%{opacity:1}50%{opacity:.8}}'
  const halo = (light, rings, i) => {
    const [x, y, reach] = [light.x * H, (1 - light.y) * H, light.reach * H]
    let out = ''
    for (let ring = 0; ring < rings; ring++) {
      const radius = ((ring + 0.5) / rings) * reach, around = 2 * Math.PI * radius, dabs = 5 + ring * 5
      const far = (ring + 0.5) / rings
      out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(radius)}" stroke="${far < 0.4 ? '#fff099' : far < 0.75 ? '#f2c747' : '#8cbd6b'}" stroke-width="${f((reach / rings) * 0.6)}" stroke-dasharray="${f((around / dabs) * 0.66)} ${f((around / dabs) * 0.34)}" stroke-dashoffset="${f(rnd() * 40)}" stroke-opacity="${f(1 - far * far * 0.85)}"/>`
    }
    const secs = onTick(3 + rnd() * 3)
    return `<g fill="none" style="animation:pn-glow ${secs}s steps(${Math.round(secs * 2.5)},end) -${onTick(rnd() * secs)}s infinite">${out}</g>${i < 0 ? '' : `<circle cx="${f(x)}" cy="${f(y)}" r="${f(reach * 0.17)}" fill="#fff5b3"/>`}`
  }
  const moonX = MOON.x * H, moonY = (1 - MOON.y) * H
  const lights = halo(MOON, 7, -1) + `<path d="M${f(moonX + 8)} ${f(moonY - 35)}A36 36 0 1 1 ${f(moonX + 8)} ${f(moonY + 35)}A28 28 0 1 0 ${f(moonX + 8)} ${f(moonY - 35)}Z" fill="#ffb838"/>` + STARS.map((s, i) => halo(s, 4, i)).join('')

  // The hills, with a dark line along their top and strokes that follow the slope.
  const ridge = (x) => 0.31 + 0.06 * Math.sin(x * 2.1 + 1) + 0.03 * Math.sin(x * 5.3 + 0.4)
  let hills = `M0 ${H}`
  for (let px = 0; px <= W; px += 20) hills += `L${px} ${f((1 - ridge(px / H)) * H)}`
  let hillDabs = ['', '']
  for (let i = 0; i < 150; i++) {
    const x = rnd() * WIDE, down = rnd() * 0.1 + 0.012, y = ridge(x) - down, slope = (ridge(x + 0.03) - ridge(x)) * 0.8
    hillDabs[i % 2] += `M${f(x * H)} ${f((1 - y) * H)}l${f(52 + rnd() * 30)} ${f(-slope * H * 1.9)}`
  }

  // The village: a row of houses with pitched roofs, some with a lit window or two, and a steeple.
  let walls = '', roofs = '', panes = ''
  for (let lot = 0; lot < 16; lot++) {
    const left = lot * 105, isSteeple = lot === 9
    if (!isSteeple && rnd() < 0.18) continue
    const wall = isSteeple ? 100 : 40 + 45 * rnd(), roof = isSteeple ? 150 : 40, half = isSteeple ? 16 : 42, mid = left + 52, foot = H * 0.8
    walls += `<path d="M${mid - half} ${foot}V${f(foot - wall)}H${mid}V${foot}Z" fill="#1a214a"/><path d="M${mid} ${foot}V${f(foot - wall)}H${mid + half}V${foot}Z" fill="#0d122b"/>`
    roofs += `<path d="M${mid - half} ${f(foot - wall)}L${mid} ${f(foot - wall - roof)}L${mid + half} ${f(foot - wall)}Z" fill="#151a47"/>`
    if (!isSteeple) for (const side of [-1, 1]) {
      if (rnd() < 0.5) continue
      const secs = onTick(1.4 + rnd() * 2)
      panes += `<rect x="${f(mid + side * 21 - 5)}" y="${f(foot - 36)}" width="10" height="20" style="animation:pn-lamp ${secs}s steps(2,end) -${onTick(rnd() * secs)}s infinite"/>`
    }
  }

  // The field in front, in wavy strokes, with a dab of window light here and there.
  const field = ['', '', '']
  for (let i = 0; i < 190; i++) {
    const x = rnd() * W, y = H * 0.81 + rnd() * H * 0.19, lean = 10 * Math.sin(x / 150)
    field[rnd() > 0.93 ? 2 : i % 2] += `M${f(x)} ${f(y)}q${f(40 + rnd() * 20)} ${f(lean - 8)} ${f(86 + rnd() * 40)} ${f(lean)}`
  }

  // The cypress: a dark flame of a tree with upright strokes in it.
  const treeX = 0.215 * W
  let left = '', right = ''
  for (let i = 0; i <= 40; i++) {
    const grown = i / 40, y = 0.04 + grown * 0.8
    const girth = (0.075 * (1 - grown) * (1 + 0.9 * grown) * (1 + 0.2 * Math.sin(y * 40 + 2 * Math.sin(y * 11))) + 0.003) * H
    const lean = 0.012 * Math.sin(y * 17) * H
    left += `${i ? 'L' : 'M'}${f(treeX + lean - girth)} ${f((1 - y) * H)}`
    right = `L${f(treeX + lean + girth)} ${f((1 - y) * H)}` + right
  }
  let bark = ''
  for (let i = 0; i < 46; i++) {
    const grown = rnd() * 0.85, y = 0.06 + grown * 0.8, girth = 0.07 * (1 - grown) * (1 + 0.9 * grown) * H
    bark += `M${f(treeX + (rnd() - 0.5) * girth * 1.5)} ${f((1 - y) * H)}q${f((rnd() - 0.5) * 22)} -30 0 -${f(54 + rnd() * 30)}`
  }

  return svgDoc({
    css,
    body:
      `<rect width="${W}" height="${H}" fill="#060d2b"/>` +
      `<g fill="none" stroke-width="13" stroke-linecap="round">${sky.map((d, i) => `<path d="${d}" stroke="${BLUES[i]}"/>`).join('')}</g>` +
      lights +
      `<path d="${hills}L${W} ${H}Z" fill="#0a0f2e" stroke="#04061a" stroke-width="7"/>` +
      `<g fill="none" stroke-width="13" stroke-linecap="round"><path d="${hillDabs[0]}" stroke="#1c2459"/><path d="${hillDabs[1]}" stroke="#2f3d80"/></g>` +
      walls + roofs + `<g fill="#ffc542">${panes}</g>` +
      `<rect y="${H * 0.8}" width="${W}" height="${H * 0.2}" fill="#050b1a"/>` +
      `<g fill="none" stroke-width="15" stroke-linecap="round"><path d="${field[0]}" stroke="#0d2147"/><path d="${field[1]}" stroke="#1a3d55"/><path d="${field[2]}" stroke="#c9a23f"/></g>` +
      `<path d="${left}${right}Z" fill="#030806"/><path d="${bark}" fill="none" stroke="#15301f" stroke-width="9" stroke-linecap="round"/>`,
  })
}
