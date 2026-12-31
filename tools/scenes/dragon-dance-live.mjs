// Dragon Dance Live's picture for wherever its shader (tools/shaders/dragon-dance-live.ts) does
// not play: the same street on Lunar New Year's night from the same measures, as flat shapes. The
// shopfront with its two big lanterns, the round window with the paper-cut goat, the string of
// firecrackers, and the table with oranges and a teapot; the gold and red dragon on its poles
// with the dancers under it; strings of lanterns across the street; plum branches in the top
// corners; and fireworks over the roofs. The lanterns swing, the dragon rises and falls and nods
// its head, the fireworks open and fade, and now and then sparks run up the firecrackers, all in
// steps on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

// As in the shader.
const GROUND = 0.17
const EAVE = 0.655
const RIDGE = 0.8
const COL_A = 0.007
const COL_B = 0.192
const WIN_X = 0.098
const WIN_Y = 0.455
const WIN_R = 0.07
const CR_X = 0.238
const CR_TOP = 0.7
const CR_FOOT = 0.3
const HEAD = 0.135
const NECK = 0.17
const POLE = 0.31
const GAP = 0.16
const WIDE = W / H
const TWIG = [
  [-0.03, 1.02, 0.035, 0.955, 0.012, 0.009],
  [0.035, 0.955, 0.1, 0.925, 0.009, 0.007],
  [0.1, 0.925, 0.165, 0.9, 0.007, 0.005],
  [0.165, 0.9, 0.225, 0.858, 0.005, 0.0022],
  [0.06, 0.945, 0.085, 0.99, 0.005, 0.002],
  [0.1, 0.925, 0.115, 0.87, 0.005, 0.002],
  [0.165, 0.9, 0.2, 0.93, 0.004, 0.0015],
  [0.035, 0.955, 0.02, 0.9, 0.005, 0.002],
]
const BLOOM = [
  [0.087, 0.992, 0.014],
  [0.116, 0.866, 0.014],
  [0.202, 0.933, 0.013],
  [0.228, 0.855, 0.012],
  [0.019, 0.896, 0.014],
  [0.136, 0.912, 0.011],
  [0.062, 0.94, 0.011],
  [0.172, 0.884, 0.008],
  [0.103, 0.957, 0.008],
]
const CUT = [
  [0.016, 0.004, 0.027, 0.023, 0.011, 0.008],
  [0.028, 0.027, 0.043, 0.019, 0.0095, 0.0062],
  [0.024, 0.031, 0.013, 0.036, 0.004, 0.002],
  [0.038, 0.012, 0.037, 0.0, 0.003, 0.001],
  [-0.032, 0.006, -0.041, 0.019, 0.0042, 0.002],
  [0.016, -0.014, 0.02, -0.046, 0.0042, 0.003],
  [0.007, -0.016, 0.003, -0.046, 0.0042, 0.003],
  [-0.021, -0.014, -0.027, -0.046, 0.0042, 0.003],
  [-0.012, -0.016, -0.01, -0.046, 0.0042, 0.003],
  [-0.044, -0.05, 0.044, -0.05, 0.0028, 0.0028],
]
const WATCH = [
  [0.35, 0.098, 0.025],
  [0.297, 0.052, 0.018],
  [0.57, 0.078, 0.024],
  [0.76, 0.06, 0.022],
  [-0.02, 0.074, 0.026],
  [-0.226, 0.058, 0.023],
]
// From the sidebar's edge, from the right edge, and up from the foot: all in window heights.
const XL = (x) => 0.165 * W + x * H
const XR = (x) => W - x * H
const Y = (v) => H - v * H
const col = (r, g, b) => '#' + [r, g, b].map((c) => Math.round(255 * Math.min(1, Math.max(0, c))).toString(16).padStart(2, '0')).join('')
const mix = (a, b, t) => a + (b - a) * t
const unit = (t) => Math.min(1, Math.max(0, t))
const smooth = (a, b, v) => { const t = unit((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const { sin, cos, sqrt, PI } = Math
const eaveL = (xl) => EAVE + 0.09 * smooth(0.1, 0.3, xl) ** 2
const topL = (xl) => mix(RIDGE, 0.75, unit((xl - 0.21) / 0.09))
const eaveR = (xr) => 0.58 + 0.055 * smooth(0.2, 0.38, xr) ** 2
const topR = (xr) => mix(0.675, 0.64, unit((xr - 0.3) / 0.08))
// The dragon, held at one moment of its dance.
const NOW = 22.05
const wave = (x) => 0.4 + 0.055 * sin(x * 8.5 - NOW * 1.5) + 0.02 * sin(x * 3.7 + NOW * 0.6)
const girth = (x) => 0.031 * smooth(0.3, 0.56, WIDE * 0.835 - x) * (0.78 + 0.22 * smooth(1.1, 0.2, x))

export default function scene() {
  const rnd = rng(0x7a27)
  const sheet = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more}/>`
  const dot = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 1 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 1 ${f(-2 * r)} 0z`
  const rect = (x0, y0, x1, y1) => `M${f(Math.min(x0, x1))} ${f(Math.min(y0, y1))}h${f(Math.abs(x1 - x0))}v${f(Math.abs(y1 - y0))}h${f(-Math.abs(x1 - x0))}z`
  // A limb that thins from one end to the other, in points.
  const taper = (ax, ay, ra, bx, by, rb) => {
    const len = Math.hypot(bx - ax, by - ay) || 1
    const nx = -(by - ay) / len
    const ny = (bx - ax) / len
    const quad = [[ax + nx * ra, ay + ny * ra], [bx + nx * rb, by + ny * rb], [bx - nx * rb, by - ny * rb], [ax - nx * ra, ay - ny * ra]]
    const turn = quad.reduce((s, q, i) => s + q[0] * quad[(i + 1) % 4][1] - quad[(i + 1) % 4][0] * q[1], 0)
    const pts = turn < 0 ? quad.reverse() : quad
    return `M${pts.map((q) => `${f(q[0])} ${f(q[1])}`).join('L')}z` + dot(ax, ay, ra) + dot(bx, by, rb)
  }
  // The same in the shader's own measures: `at` turns x into points.
  const limb = (at, ax, ay, bx, by, ra, rb) => taper(at(ax), Y(ay), ra * H, at(bx), Y(by), rb * H)
  const steps = (seconds) => `${onTick(seconds)}s steps(${Math.round(onTick(seconds) * 10)},end)`

  // Stars high up.
  let stars = ''
  for (let i = 0; i < 46; i++) stars += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H * 0.32)}" r="${f(0.6 + rnd() * 0.9)}" opacity="${f(0.25 + 0.6 * rnd())}"/>`

  // A firework: arms out from the middle with a bright head on each, and a ring of short arms
  // inside. It opens, hangs, sinks a little, and fades; with motion off it stays open.
  const burst = (cx, cy, reach, color, delay) => {
    let arms = ''
    let inner = ''
    let heads = ''
    for (let i = 0; i < 22; i++) {
      const a = ((i + 0.5 * rnd()) / 22) * 2 * PI
      const tip = reach * (0.55 + 0.45 * rnd())
      arms += `M${f(cx + cos(a) * tip * 0.45)} ${f(cy + sin(a) * tip * 0.45)}L${f(cx + cos(a) * tip)} ${f(cy + sin(a) * tip)}`
      heads += dot(cx + cos(a) * tip, cy + sin(a) * tip, 2.6)
      const short = reach * (0.3 + 0.2 * rnd())
      inner += `M${f(cx + cos(a + 0.14) * short * 0.6)} ${f(cy + sin(a + 0.14) * short * 0.6)}L${f(cx + cos(a + 0.14) * short)} ${f(cy + sin(a + 0.14) * short)}`
    }
    return (
      `<g style="transform-origin:${f(cx)}px ${f(cy)}px;animation:dd-burst ${onTick(5)}s steps(1,end) ${onTick(delay)}s infinite backwards">` +
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(reach * 0.9)}" fill="${color}" opacity=".09"/>` +
      `<path d="${arms}" stroke="${color}" stroke-width="4" stroke-linecap="round"/><path d="${inner}" stroke="#fff1d6" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>${sheet(heads, '#fff6e6')}</g>`
    )
  }
  const fireworks = burst(XL(0.2), Y(0.9), 170, col(1, 0.3, 0.22), 0) + burst(XR(0.22), Y(0.8), 185, col(1, 0.8, 0.38), 1.7) + burst(0.56 * W, Y(0.85), 160, col(0.4, 1, 0.6), 3.3)

  // The far side of the street: houses with roofs that turn up at both ends, lit windows, and
  // small red lanterns under each eave.
  let walls = ''
  let roofs = ''
  let panes = ''
  let lamps = ''
  for (let c = 2; c <= 6; c++) {
    const mid = (c + 0.5 - 0.37) * 0.21
    const wallTop = 0.41 + 0.1 * rnd()
    walls += rect(H * (mid - 0.088), Y(wallTop), H * (mid + 0.088), Y(0.2))
    let over = ''
    let under = ''
    for (let i = -10; i <= 10; i++) {
      const ax = Math.abs(i / 10)
      const x = H * (mid + (i / 10) * 0.105)
      over += `${i === -10 ? 'M' : 'L'}${f(x)} ${f(Y(wallTop + 0.07 - 0.045 * ax * ax + 0.035 * ax ** 6))}`
      under = `L${f(x)} ${f(Y(wallTop + 0.04 * ax ** 6))}` + under
    }
    roofs += over + under + 'z'
    for (let ix = 1; ix < 5; ix++) for (let v = 0.262; v < wallTop - 0.07; v += 0.062) if (rnd() > 0.45) panes += rect(H * (mid - 0.105 + (ix + 0.25) * 0.035), Y(v + 0.034), H * (mid - 0.105 + (ix + 0.75) * 0.035), Y(v))
    for (let i = -3; i <= 3; i++) lamps += dot(H * (mid + i * 0.026), Y(wallTop - 0.017), 6)
  }
  const farSide =
    sheet(walls, col(0.085, 0.042, 0.055)) + sheet(roofs, col(0.07, 0.055, 0.095)) +
    `<g style="animation:dd-waver ${steps(2.3)} infinite alternate">${sheet(panes, col(0.95, 0.58, 0.24))}${sheet(lamps, col(1, 0.42, 0.16))}</g>`

  // The street: wet stone running away from you, with the lights lying on it.
  let joints = ''
  for (const k of [8, 9, 10, 11, 12, 14, 16, 19, 23, 28, 36]) joints += `M0 ${f(Y(0.262 - 1.7 / k))}H${W}`
  const street =
    `<rect y="${f(Y(0.24))}" width="${W}" height="${f(0.24 * H)}" fill="url(#ddStone)"/><path d="${joints}" stroke="${col(0.05, 0.03, 0.04)}" stroke-width="2" opacity=".5"/>` +
    `<ellipse cx="${f(XL(0.1))}" cy="${f(Y(0.09))}" rx="250" ry="110" fill="url(#ddPool)"/><ellipse cx="${f(XR(0.28))}" cy="${f(Y(0.11))}" rx="420" ry="120" fill="url(#ddGoldPool)"/>`

  // The house across the street on the right: red posts, a lit band of lattice under the eave,
  // a tiled roof that turns up at its near end, and a row of lanterns.
  let roofR = `M${W} ${f(Y(topR(0)))}`
  let eaveLine = ''
  let ribsR = ''
  for (let x = 0; x <= 0.3801; x += 0.02) roofR += `L${f(XR(x))} ${f(Y(topR(x)))}`
  for (let x = 0.38; x >= -0.0001; x -= 0.02) {
    roofR += `L${f(XR(x))} ${f(Y(eaveR(x)))}`
    eaveLine += `${eaveLine ? 'L' : 'M'}${f(XR(x))} ${f(Y(eaveR(x) - 0.004))}`
  }
  for (let x = 0.005; x < 0.37; x += 0.021) ribsR += `M${f(XR(x))} ${f(Y(eaveR(x)))}V${f(Y(topR(x)))}`
  let lattice = ''
  for (let x = 0.007; x < 0.32; x += 0.014) lattice += `M${f(XR(x))} ${f(Y(0.527))}V${f(Y(0.563))}`
  let rowLamps = ''
  for (let k = 0; k <= 5; k++) rowLamps += `<ellipse cx="${f(XR(k * 0.055))}" cy="${f(Y(eaveR(k * 0.055) - 0.034))}" rx="12.5" ry="11" fill="url(#ddPaper)"/>`
  const houseR =
    sheet(rect(XR(0.33), Y(eaveR(0.2)), W, Y(0.205)), col(0.1, 0.042, 0.045)) +
    sheet([0, 0.16, 0.32].map((x) => rect(XR(x + 0.008), Y(0.58), XR(x - 0.008), Y(0.205))).join(''), col(0.3, 0.06, 0.05)) +
    `<g style="animation:dd-waver ${steps(2.9)} infinite alternate">${sheet(rect(XR(0.322), Y(0.563), W, Y(0.527)), col(0.7, 0.4, 0.15))}</g>` +
    `<path d="${lattice}M${f(XR(0.322))} ${f(Y(0.545))}H${W}" stroke="${col(0.16, 0.06, 0.05)}" stroke-width="3.4"/>` +
    sheet(roofR + 'z', 'url(#ddTileR)') + `<path d="${ribsR}" stroke="${col(0.045, 0.04, 0.07)}" stroke-width="5" opacity=".7"/>` +
    `<path d="${eaveLine}" fill="none" stroke="${col(0.42, 0.08, 0.06)}" stroke-width="10"/>` +
    `<g style="animation:dd-waver ${steps(1.9)} infinite alternate">${rowLamps}</g>`

  // A round paper lantern hanging from a knot: a soft light round it, a cord and a tassel, the
  // paper, and a gold cap above and below. It swings from the knot in steps.
  const lantern = (kx, ky, big, i, dim, swings = true) => {
    const cy = ky + big * 2.1
    const inner =
      `<circle cx="${f(kx)}" cy="${f(cy)}" r="${f(big * 3.3)}" fill="url(#ddGlow)"/>` +
      `<path d="M${f(kx)} ${f(ky)}V${f(cy + big * 1.9)}" stroke="${col(0.84, 0.13, 0.08)}" stroke-width="${f(Math.max(1.2, big * 0.15))}"/>` +
      sheet(rect(kx - big * 0.22, cy + big * 1.8, kx + big * 0.22, cy + big * 2.75), col(0.84, 0.13, 0.08)) +
      `<ellipse cx="${f(kx)}" cy="${f(cy)}" rx="${f(big * 1.14)}" ry="${f(big)}" fill="url(#ddPaper)"/>` +
      `<path d="M${f(kx - big * 0.46)} ${f(cy - big * 1.01)}h${f(big * 0.92)}M${f(kx - big * 0.46)} ${f(cy + big * 1.01)}h${f(big * 0.92)}" stroke="${col(0.95, 0.72, 0.3)}" stroke-width="${f(Math.max(1.4, big * 0.22))}"/>`
    const seconds = onTick(2.2 + 0.3 * (i % 5))
    return swings
      ? `<g opacity="${dim}" style="transform-origin:${f(kx)}px ${f(ky)}px;animation:dd-sway ${seconds}s steps(${Math.round(seconds * 10)},end) -${onTick((i * 0.7) % 3)}s infinite alternate">${inner}</g>`
      : `<g opacity="${dim}">${inner}</g>`
  }
  // A string of them across the street, sagging in the middle.
  const strung = (y0, sag, gap, big, phase, dim, swings) => {
    const line = (x) => y0 - sag * 4 * (x / WIDE) * (1 - x / WIDE)
    let cord = ''
    for (let x = 0; x <= WIDE + 0.001; x += 0.08) cord += `${cord ? 'L' : 'M'}${f(x * H)} ${f(Y(line(x)))}`
    let out = `<path d="${cord}" fill="none" stroke="${col(0.13, 0.06, 0.05)}" stroke-width="2.2"/>`
    for (let i = Math.floor(phase); (i + 0.5 - phase) * gap < WIDE + big; i++) {
      const kx = (i + 0.5 - phase) * gap
      if (kx > -big) out += lantern(kx * H, Y(line(kx)), big * H, i, dim, swings)
    }
    return out
  }

  // The dancers, seen from behind: red shirts, a gold sash, dark trousers, both arms up.
  const dancer = (mid) => {
    const at = (x) => XR(mid - x)
    return (
      sheet(limb(at, -0.009, 0.152, -0.013, 0.082, 0.0085, 0.0065) + limb(at, 0.009, 0.152, 0.014, 0.082, 0.0085, 0.0065), col(0.075, 0.045, 0.06)) +
      sheet(limb(at, 0, 0.156, 0, 0.212, 0.0165, 0.0185) + limb(at, -0.017, 0.214, -0.004, 0.268, 0.0062, 0.005) + limb(at, 0.017, 0.214, 0.004, 0.25, 0.0062, 0.005), col(0.42, 0.075, 0.06)) +
      sheet(rect(at(-0.0165), Y(0.168), at(0.0165), Y(0.158)), col(0.85, 0.6, 0.2)) + sheet(dot(at(0), Y(0.243), 13.5), col(0.05, 0.03, 0.04))
    )
  }
  const poles = []
  for (let k = 0; WIDE * 0.835 - (POLE + GAP * k) > 0.44; k++) poles.push(POLE + GAP * k)
  const dancers = dancer(HEAD) + poles.map(dancer).join('')

  // The dragon: a gold ribbon of scales with a red fin along its back, a pale belly, and a
  // fringe underneath, on poles, and its head on the leader's pole.
  const tall = (x) => girth(x) * sqrt(1 + ((wave(x + 0.004) - wave(x)) / 0.004) ** 2)
  const alongAt = (q, from = NECK, to = 1.04) => {
    let d = ''
    for (let x = from; x <= to + 0.0001; x += 0.016) d += `${d ? 'L' : 'M'}${f(XR(x))} ${f(Y(wave(x) + q * tall(x)))}`
    return d
  }
  const band = (q0, q1) => {
    let d = alongAt(q1)
    for (let x = 1.04; x >= NECK - 0.0001; x -= 0.016) d += `L${f(XR(x))} ${f(Y(wave(x) + q0 * tall(x)))}`
    return d + 'z'
  }
  let fin = ''
  for (let x = NECK + 0.004; x < 1.02; x += 0.042) fin += `M${f(XR(x))} ${f(Y(wave(x) + 0.92 * tall(x)))}L${f(XR(x + 0.021))} ${f(Y(wave(x + 0.021) + 1.72 * tall(x + 0.021)))}L${f(XR(x + 0.042))} ${f(Y(wave(x + 0.042) + 0.92 * tall(x + 0.042)))}z`
  let poleLines = `M${f(XR(HEAD))} ${f(Y(0.2))}V${f(Y(wave(NECK + 0.02) - 0.03))}`
  for (const px of poles) poleLines += `M${f(XR(px))} ${f(Y(0.2))}V${f(Y(wave(px) - girth(px) * 0.5))}`
  const body =
    `<path d="${poleLines}" stroke="${col(0.42, 0.26, 0.13)}" stroke-width="7"/>` +
    `<path d="${alongAt(-1.2)}" fill="none" stroke="${col(1, 0.86, 0.52)}" stroke-width="9" stroke-dasharray="5 4"/>` +
    sheet(fin, col(1, 0.36, 0.12)) + sheet(band(-1, 1), 'url(#ddScale)') + sheet(band(0.66, 1), col(0.92, 0.16, 0.1)) + sheet(band(-1, -0.56), col(1, 0.9, 0.62)) +
    [-0.3, 0.06, 0.42].map((q, i) => `<path d="${alongAt(q)}" fill="none" stroke="${col(0.86, 0.38, 0.07)}" stroke-width="6" stroke-dasharray="4 17" stroke-dashoffset="${i * 10}"/>`).join('') +
    `<path d="${alongAt(-0.78)}" fill="none" stroke="${col(0.9, 0.3, 0.2)}" stroke-width="12" stroke-dasharray="2.5 38"/>`
  // The head, drawn round its own middle: x toward the right edge, y up.
  const P = (x, y) => [x * H, -y * H]
  const part = (ax, ay, bx, by, ra, rb) => taper(...P(ax, ay), ra * H, ...P(bx, by), rb * H)
  let maneA = ''
  let maneB = ''
  for (let i = 0; i < 5; i++) {
    const d = part(-0.03, 0.045 - 0.026 * i, -0.125 - 0.012 * (i % 2), 0.075 - 0.04 * i, 0.016, 0.002)
    if (i % 2) maneB += d
    else maneA += d
  }
  let teeth = ''
  for (let x = 0.03; x < 0.094; x += 0.0125) teeth += `M${f(x * H)} ${f(0.0305 * H)}L${f((x + 0.00625) * H)} ${f(0.0435 * H)}L${f((x + 0.0125) * H)} ${f(0.0305 * H)}z`
  let neckScales = ''
  for (let i = 0; i < 9; i++) neckScales += dot(-(0.03 + 0.016 * (i % 3) + 0.008 * (Math.floor(i / 3) % 2)) * H, (-0.012 + 0.016 * Math.floor(i / 3) - 0.004) * H, 3.4)
  const head =
    sheet(maneA, col(0.96, 0.24, 0.12)) + sheet(maneB, col(1, 0.58, 0.14)) +
    sheet(part(-0.035, 0.036, -0.082, 0.092, 0.0075, 0.003) + part(-0.02, 0.04, -0.06, 0.107, 0.008, 0.0038) + part(-0.043, 0.079, -0.018, 0.109, 0.005, 0.002), col(0.96, 0.84, 0.52)) +
    sheet(part(0.008, -0.055, -0.008, -0.108, 0.011, 0.002) + part(0.034, -0.064, 0.024, -0.112, 0.009, 0.002) + part(0.058, -0.066, 0.055, -0.1, 0.007, 0.002), col(1, 0.93, 0.78)) +
    sheet(part(0.094, -0.004, 0.134, 0.022, 0.0042, 0.003) + part(0.134, 0.022, 0.16, 0.062, 0.003, 0.0012), col(0.95, 0.2, 0.12)) +
    sheet(part(-0.012, -0.038, 0.072, -0.064, 0.0175, 0.011), col(0.96, 0.7, 0.3)) + sheet(part(0.0, -0.03, 0.076, -0.041, 0.0125, 0.0115), col(0.42, 0.04, 0.05)) + sheet(part(0.022, -0.046, 0.074, -0.048, 0.006, 0.004), col(0.96, 0.3, 0.24)) +
    `<circle cx="-46" cy="12" r="41" fill="url(#ddFace)"/><ellipse cx="-5" cy="-6" rx="52" ry="46" fill="url(#ddFace)"/>` + sheet(part(0.02, 0.0, 0.082, -0.007, 0.03, 0.0245), 'url(#ddFace)') +
    sheet(neckScales, col(0.86, 0.4, 0.08)) + sheet(teeth, col(1, 0.97, 0.9)) +
    sheet(dot(99, -6, 13.5), col(0.92, 0.15, 0.1)) + sheet(dot(104, -4, 4), col(0.3, 0.03, 0.04)) +
    sheet(part(-0.004, 0.045, 0.05, 0.041, 0.0085, 0.0045) + part(0.05, 0.041, 0.067, 0.054, 0.0045, 0.001), col(0.95, 0.3, 0.1)) + sheet(dot(-2, -62, 9.5), col(0.95, 0.16, 0.12)) +
    sheet(dot(22, -21, 19.5), col(0.6, 0.12, 0.06)) + sheet(dot(22, -21, 16.5), col(1, 0.98, 0.94)) + sheet(dot(26, -20, 9), col(0.05, 0.03, 0.04)) + sheet(dot(29, -24, 3), '#fff')
  const dragon =
    `<g style="animation:dd-rise ${steps(3.2)} infinite alternate">${body}` +
    `<g transform="translate(${f(XR(HEAD))} ${f(Y(wave(NECK + 0.02) + 0.02))})"><g style="animation:dd-nod ${steps(2.6)} infinite alternate">${head}</g></g></g>`

  // The shopfront on the left: dark planks, a band of gold fretwork under a painted beam, two
  // red columns on stone feet, and the step it stands on.
  let planks = ''
  for (let x = 0.031 * Math.ceil(-0.264 / 0.031); x < 0.2; x += 0.031) planks += `M${f(XL(x))} ${f(Y(0.585))}V${f(Y(GROUND))}`
  let fret = `M0 ${f(Y(0.6015))}H${f(XL(0.2))}`
  for (let x = -0.2535; x < 0.2; x += 0.0195) fret += `M${f(XL(x))} ${f(Y(0.618))}V${f(Y(0.585))}`
  let diamonds = ''
  for (let x = -0.255; x < 0.2; x += 0.03) diamonds += `M${f(XL(x - 0.0112))} ${f(Y(0.6355))}L${f(XL(x))} ${f(Y(0.6421))}L${f(XL(x + 0.0112))} ${f(Y(0.6355))}L${f(XL(x))} ${f(Y(0.6289))}z`
  const front =
    sheet(rect(0, Y(0.66), XL(0.2), Y(GROUND)), col(0.15, 0.05, 0.045)) + `<ellipse cx="${f(XL(WIN_X))}" cy="${f(Y(WIN_Y))}" rx="260" ry="250" fill="url(#ddLamplight)"/>` +
    `<path d="${planks}" stroke="${col(0.07, 0.025, 0.025)}" stroke-width="3"/>` + sheet(rect(0, Y(GROUND + 0.003), XL(0.216), Y(GROUND - 0.014)), col(0.23, 0.18, 0.18)) +
    sheet(rect(0, Y(0.618), XL(0.2), Y(0.585)), col(0.12, 0.04, 0.04)) + `<path d="${fret}" stroke="${col(0.86, 0.6, 0.2)}" stroke-width="3.6"/>` +
    sheet(rect(0, Y(0.66), XL(0.2), Y(0.618)), col(0.06, 0.24, 0.25)) + sheet(diamonds, col(0.92, 0.68, 0.24)) +
    [COL_A, COL_B].map((x) => sheet(rect(XL(x - 0.009), Y(0.63), XL(x + 0.009), Y(GROUND)), 'url(#ddColumn)') + sheet(rect(XL(x - 0.012), Y(GROUND + 0.022), XL(x + 0.012), Y(GROUND)), col(0.3, 0.26, 0.26))).join('')

  // The round window: a wooden ring, lit paper, and a red paper-cut of a goat pasted on it
  // inside a scalloped border, with a flower, an eye, and two curls of wool snipped out.
  const G = (x) => XL(WIN_X + x)
  const GY = (y) => Y(WIN_Y + y)
  let border = ''
  let hole = ''
  for (let i = 0; i <= 110; i++) {
    const a = (i / 110) * 2 * PI
    const r = (WIN_R - 0.005 - 0.0045 * Math.abs(sin(a * 11))) * H
    border += `${i ? 'L' : 'M'}${f(G(0) + cos(a) * r)} ${f(GY(0) - sin(a) * r)}`
    hole = `${i === 110 ? 'M' : 'L'}${f(G(0) + cos(a) * (r - 6.5))} ${f(GY(0) - sin(a) * (r - 6.5))}` + hole
  }
  let goat = `M${f(G(-0.035))} ${f(GY(-0.003))}a31 20 0 1 1 62 0a31 20 0 1 1 -62 0z`
  for (const [ax, ay, bx, by, ra, rb] of CUT) goat += taper(G(ax), GY(ay), ra * H, G(bx), GY(by), rb * H)
  for (let x = -0.033; x < 0.04; x += 0.022) goat += `M${f(G(x - 0.0032))} ${f(GY(-0.05))}L${f(G(x))} ${f(GY(-0.037))}L${f(G(x + 0.0032))} ${f(GY(-0.05))}z`
  let snips = dot(G(-0.004), GY(-0.003), 2.6) + dot(G(0.031), GY(0.0275), 1.9)
  for (let i = 0; i < 5; i++) snips += dot(G(-0.004 + 0.0078 * cos((i / 5) * 2 * PI + 0.3)), GY(-0.003 + 0.0078 * sin((i / 5) * 2 * PI + 0.3)), 2.7)
  const paperCut = col(0.74, 0.065, 0.05)
  const windowL =
    `<circle cx="${f(G(0))}" cy="${f(GY(0))}" r="${f((WIN_R + 0.014) * H)}" fill="${col(0.34, 0.09, 0.06)}"/><circle cx="${f(G(0))}" cy="${f(GY(0))}" r="${f((WIN_R + 0.0075) * H)}" fill="none" stroke="${col(0.92, 0.66, 0.25)}" stroke-width="4.4"/>` +
    `<g style="animation:dd-waver ${steps(3.1)} infinite alternate"><circle cx="${f(G(0))}" cy="${f(GY(0))}" r="${f(WIN_R * H)}" fill="url(#ddWindow)"/></g>` +
    sheet(border + 'z' + hole + 'z', paperCut, ' fill-rule="evenodd"') + sheet(goat, paperCut) +
    `<path d="M${f(G(0.018))} ${f(GY(0.0265))}A12.5 12.5 0 1 1 ${f(G(0.0265))} ${f(GY(0.038))}" fill="none" stroke="${paperCut}" stroke-width="6.4"/>` +
    sheet(snips, col(1, 0.76, 0.42)) +
    `<path d="M${f(G(-0.022))} ${f(GY(0.008))}a6 6 0 0 1 0 -12M${f(G(0.012))} ${f(GY(0.0085))}a5.5 5.5 0 0 0 0 -11" fill="none" stroke="${col(1, 0.76, 0.42)}" stroke-width="2.8"/>`

  // The table in front: a red cloth with a gold hem, a dish of oranges, and a clay teapot.
  let hem = `M${f(XL(0.03))} ${f(Y(0.136))}`
  for (let x = 0.03; x <= 0.1701; x += 0.006) hem += `L${f(XL(x))} ${f(Y(0.136 + (Math.round((x - 0.03) / 0.006) % 2 ? 0.006 : 0)))}`
  let oranges = ''
  ;[[0.062, 0.2275], [0.08, 0.2275], [0.098, 0.2275], [0.071, 0.2495], [0.089, 0.2495], [0.08, 0.271]].forEach(([x, y]) => { oranges += `<circle cx="${f(XL(x))}" cy="${f(Y(y))}" r="13" fill="url(#ddOrange)"/>` })
  const table =
    sheet(rect(XL(0.042), Y(0.15), XL(0.05), Y(0.1)) + rect(XL(0.15), Y(0.15), XL(0.158), Y(0.1)), col(0.16, 0.07, 0.05)) +
    sheet(rect(XL(0.03), Y(0.202), XL(0.17), Y(0.14)), col(0.66, 0.065, 0.055)) + `<path d="${hem}" fill="none" stroke="${col(0.95, 0.7, 0.25)}" stroke-width="5"/>` +
    sheet(rect(XL(0.026), Y(0.209), XL(0.174), Y(0.2)), col(0.9, 0.62, 0.22)) + sheet(rect(XL(0.05), Y(0.2145), XL(0.11), Y(0.209)), col(0.95, 0.9, 0.82)) + oranges +
    sheet(limb(XL, 0.082, 0.284, 0.093, 0.29, 0.0045, 0.001), col(0.2, 0.5, 0.2)) +
    `<path d="M${f(XL(0.115))} ${f(Y(0.2472))}A11.5 11.5 0 0 0 ${f(XL(0.115))} ${f(Y(0.2248))}" fill="none" stroke="${col(0.5, 0.2, 0.13)}" stroke-width="6"/>` +
    sheet(limb(XL, 0.154, 0.232, 0.171, 0.251, 0.0055, 0.003), col(0.5, 0.2, 0.13)) +
    `<ellipse cx="${f(XL(0.136))}" cy="${f(Y(0.233))}" rx="23" ry="20" fill="url(#ddPot)"/><ellipse cx="${f(XL(0.136))}" cy="${f(Y(0.2535))}" rx="12" ry="4.5" fill="${col(0.56, 0.24, 0.16)}"/>` +
    sheet(dot(XL(0.136), Y(0.2605), 4.2), col(0.56, 0.24, 0.16)) + `<path d="M${f(XL(0.1135))} ${f(Y(0.232))}h45" stroke="${col(0.9, 0.66, 0.26)}" stroke-width="3"/>`

  // The roof: rows of tiles with round ends along the eave, a red board under them, and a ridge
  // that ends in an upturned finial.
  let roofL = `M0 ${f(Y(RIDGE))}`
  let boardL = ''
  let ribsL = ''
  let ends = ''
  for (let x = 0.2; x <= 0.3001; x += 0.01) roofL += `L${f(XL(x))} ${f(Y(topL(x)))}`
  for (let x = 0.3; x >= -0.2701; x -= 0.01) {
    roofL += `L${f(XL(x))} ${f(Y(eaveL(x)))}`
    boardL += `${boardL ? 'L' : 'M'}${f(XL(x))} ${f(Y(eaveL(x) - 0.0065))}`
  }
  for (let x = -0.259; x < 0.296; x += 0.0115) {
    ribsL += `M${f(XL(x))} ${f(Y(eaveL(x)))}V${f(Y(topL(x)))}`
    ends += dot(XL(x + 0.00575), Y(eaveL(x + 0.00575) + 0.003), 4.8)
  }
  const roof =
    sheet(roofL + 'z', 'url(#ddTile)') + `<path d="${ribsL}" stroke="${col(0.06, 0.05, 0.085)}" stroke-width="5.5" opacity=".75"/>` +
    `<path d="M0 ${f(Y(RIDGE - 0.006))}H${f(XL(0.21))}L${f(XL(0.3))} ${f(Y(0.751))}" fill="none" stroke="${col(0.24, 0.18, 0.21)}" stroke-width="12"/>` +
    sheet(limb(XL, 0.198, RIDGE - 0.004, 0.238, RIDGE + 0.034, 0.009, 0.003), col(0.24, 0.18, 0.21)) +
    `<path d="${boardL}" fill="none" stroke="${col(0.5, 0.085, 0.065)}" stroke-width="11"/>` + sheet(ends, col(0.56, 0.36, 0.16))

  // The firecrackers at the corner: two rows of small red tubes down a cord, gold at their ends,
  // under a gold knot. Now and then sparks run up the string.
  let tubes = ''
  let tips = ''
  for (let row = 0; row < 32; row++) {
    const cy = Y(CR_TOP - (row + 0.5) * 0.0125)
    for (const side of [-1, 1]) {
      const at = (tx, ty) => `${f(XL(CR_X) + side * (8.5 + tx * 0.906 - ty * 0.423))} ${f(cy + tx * 0.423 + ty * 0.906)}`
      tubes += `M${at(-6.5, -3.4)}L${at(6.5, -3.4)}L${at(6.5, 3.4)}L${at(-6.5, 3.4)}z`
      tips += `M${at(5.5, -3.4)}L${at(6.5, -3.4)}L${at(6.5, 3.4)}L${at(5.5, 3.4)}z`
    }
  }
  let sparks = ''
  for (let i = 0; i < 14; i++) sparks += dot(XL(CR_X) + (rnd() - 0.5) * 90, Y(CR_FOOT) - rnd() * 60 + 20, 1.6 + rnd() * 1.8)
  const crackers =
    `<path d="M${f(XL(CR_X))} ${f(Y(CR_TOP + 0.012))}V${f(Y(CR_FOOT))}" stroke="${col(0.25, 0.14, 0.08)}" stroke-width="2.4"/>` + sheet(tubes, col(0.86, 0.12, 0.07)) + sheet(tips, col(0.95, 0.72, 0.3)) +
    sheet(dot(XL(CR_X), Y(CR_TOP + 0.012), 7.5), col(0.95, 0.72, 0.3)) +
    `<g opacity="0" style="animation:dd-crack ${onTick(60)}s steps(1,end) ${onTick(21)}s infinite backwards"><circle cx="${f(XL(CR_X))}" cy="${f(Y(CR_FOOT))}" r="34" fill="url(#ddSpark)"/>${sheet(sparks, col(1, 0.9, 0.6))}` +
    `<ellipse cx="${f(XL(CR_X) + 30)}" cy="${f(Y(CR_FOOT + 0.09))}" rx="42" ry="34" fill="${col(0.62, 0.56, 0.56)}" opacity=".22"/></g>`

  // The people watching from this side of the street, seen from behind, and a child with a
  // small round lantern on a stick.
  let folk = ''
  for (const [x, y, r] of WATCH) {
    const at = x > 0 ? XL(x) : XR(-x)
    folk += dot(at, Y(y), r * H) + taper(at, Y(y - r * 3.1), r * 2.1 * H, at, Y(y - r * 7), r * 2.4 * H)
  }
  const watchers =
    `<path d="M${f(XL(0.288))} ${f(Y(0.03))}L${f(XL(0.262))} ${f(Y(0.118))}" stroke="${col(0.2, 0.12, 0.08)}" stroke-width="3.2"/>` +
    `<circle cx="${f(XL(0.262))}" cy="${f(Y(0.136))}" r="52" fill="url(#ddGlow)"/><ellipse cx="${f(XL(0.262))}" cy="${f(Y(0.136))}" rx="17.5" ry="15.5" fill="url(#ddPaper)"/>` +
    sheet(folk, 'url(#ddFolk)')

  // A plum branch in bloom in each top corner.
  const branch = (at, lift) => {
    let wood = ''
    for (const [ax, ay, bx, by, ra, rb] of TWIG) wood += limb(at, ax, ay + lift, bx, by + lift, ra, rb)
    let petals = ''
    let hearts = ''
    for (const [x, y, r] of BLOOM) {
      const turn = r * 300
      let d = ''
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * 2 * PI
        const rr = r * H * (0.62 + 0.38 * Math.abs(cos(a * 2.5 + turn)))
        d += `${i ? 'L' : 'M'}${f(at(x) + cos(a) * rr)} ${f(Y(y + lift) - sin(a) * rr)}`
      }
      petals += d + 'z'
      hearts += dot(at(x), Y(y + lift), r * H * 0.2)
    }
    return sheet(wood, col(0.13, 0.075, 0.08)) + sheet(petals, 'url(#ddPetal)') + sheet(hearts, col(1, 0.85, 0.35))
  }
  const plum = branch(XL, 0) + branch((x) => XR((x + 0.004) / 1.06), -0.012)

  return svgDoc({
    defs:
      `<linearGradient id="ddSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.018, 0.024, 0.085)}"/><stop offset=".3" stop-color="${col(0.05, 0.035, 0.11)}"/><stop offset=".6" stop-color="${col(0.22, 0.08, 0.145)}"/><stop offset="1" stop-color="${col(0.22, 0.08, 0.145)}"/></linearGradient>` +
      `<linearGradient id="ddStone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.15, 0.085, 0.1)}"/><stop offset="1" stop-color="${col(0.09, 0.05, 0.065)}"/></linearGradient>` +
      `<radialGradient id="ddPool"><stop offset="0" stop-color="${col(1, 0.5, 0.2)}" stop-opacity=".34"/><stop offset="1" stop-color="${col(1, 0.5, 0.2)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="ddGoldPool"><stop offset="0" stop-color="${col(1, 0.7, 0.25)}" stop-opacity=".22"/><stop offset="1" stop-color="${col(1, 0.7, 0.25)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="ddGlow"><stop offset="0" stop-color="${col(1, 0.34, 0.14)}" stop-opacity=".5"/><stop offset=".45" stop-color="${col(1, 0.34, 0.14)}" stop-opacity=".16"/><stop offset="1" stop-color="${col(1, 0.34, 0.14)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="ddPaper"><stop offset="0" stop-color="${col(1, 0.58, 0.28)}"/><stop offset=".55" stop-color="${col(0.95, 0.26, 0.14)}"/><stop offset="1" stop-color="${col(0.84, 0.1, 0.06)}"/></radialGradient>` +
      `<radialGradient id="ddWindow"><stop offset="0" stop-color="${col(1, 0.82, 0.5)}"/><stop offset="1" stop-color="${col(0.94, 0.55, 0.2)}"/></radialGradient>` +
      `<radialGradient id="ddLamplight"><stop offset="0" stop-color="${col(1, 0.5, 0.2)}" stop-opacity=".3"/><stop offset="1" stop-color="${col(1, 0.5, 0.2)}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="ddColumn"><stop offset="0" stop-color="${col(0.34, 0.055, 0.04)}"/><stop offset=".5" stop-color="${col(0.62, 0.1, 0.07)}"/><stop offset="1" stop-color="${col(0.34, 0.055, 0.04)}"/></linearGradient>` +
      `<linearGradient id="ddTile" x1="0" y1="${f(Y(RIDGE))}" x2="0" y2="${f(Y(EAVE))}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${col(0.17, 0.14, 0.2)}"/><stop offset=".55" stop-color="${col(0.17, 0.14, 0.2)}"/><stop offset="1" stop-color="${col(0.3, 0.135, 0.13)}"/></linearGradient>` +
      `<linearGradient id="ddTileR" x1="0" y1="${f(Y(0.675))}" x2="0" y2="${f(Y(0.58))}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${col(0.13, 0.1, 0.14)}"/><stop offset=".5" stop-color="${col(0.13, 0.1, 0.14)}"/><stop offset="1" stop-color="${col(0.22, 0.1, 0.11)}"/></linearGradient>` +
      `<linearGradient id="ddScale" x1="0" y1="${f(Y(0.5))}" x2="0" y2="${f(Y(0.3))}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${col(1, 0.72, 0.2)}"/><stop offset="1" stop-color="${col(0.95, 0.66, 0.16)}"/></linearGradient>` +
      `<linearGradient id="ddFace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(1, 0.76, 0.22)}"/><stop offset="1" stop-color="${col(0.84, 0.56, 0.14)}"/></linearGradient>` +
      `<radialGradient id="ddOrange" cx=".6" cy=".35"><stop offset="0" stop-color="${col(1, 0.68, 0.2)}"/><stop offset="1" stop-color="${col(0.86, 0.36, 0.04)}"/></radialGradient>` +
      `<radialGradient id="ddPot" cx=".35" cy=".3"><stop offset="0" stop-color="${col(0.86, 0.5, 0.36)}"/><stop offset="1" stop-color="${col(0.5, 0.2, 0.13)}"/></radialGradient>` +
      `<radialGradient id="ddPetal"><stop offset="0" stop-color="${col(0.98, 0.5, 0.58)}"/><stop offset=".5" stop-color="${col(1, 0.8, 0.85)}"/><stop offset="1" stop-color="${col(1, 0.84, 0.88)}"/></radialGradient>` +
      `<linearGradient id="ddFolk" x1="0" y1="${f(Y(0.13))}" x2="0" y2="${f(Y(0.02))}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${col(0.2, 0.09, 0.08)}"/><stop offset="1" stop-color="${col(0.045, 0.028, 0.045)}"/></linearGradient>` +
      `<radialGradient id="ddSpark"><stop offset="0" stop-color="${col(1, 0.8, 0.45)}" stop-opacity=".8"/><stop offset="1" stop-color="${col(1, 0.8, 0.45)}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="ddCalm"><stop offset=".14" stop-color="#07030a" stop-opacity=".5"/><stop offset=".2" stop-color="#07030a" stop-opacity="0"/><stop offset=".26" stop-color="#07030a" stop-opacity="0"/><stop offset=".41" stop-color="#07030a" stop-opacity=".72"/><stop offset=".8" stop-color="#07030a" stop-opacity=".72"/><stop offset=".875" stop-color="#07030a" stop-opacity="0"/></linearGradient>`,
    css:
      '@keyframes dd-waver{0%{opacity:1}100%{opacity:.84}}' +
      '@keyframes dd-sway{0%{transform:rotate(-5deg)}100%{transform:rotate(5deg)}}' +
      '@keyframes dd-rise{0%{transform:translateY(-9px)}100%{transform:translateY(9px)}}' +
      '@keyframes dd-nod{0%{transform:rotate(-5deg)}100%{transform:rotate(4deg)}}' +
      '@keyframes dd-burst{0%{opacity:0;transform:scale(.2)}2%{opacity:1;transform:scale(.36)}4%{opacity:1;transform:scale(.56)}6%{opacity:1;transform:scale(.72)}8%{opacity:1;transform:scale(.84)}10%{opacity:1;transform:scale(.92)}14%{opacity:1;transform:scale(1)}24%{opacity:.85;transform:scale(1)}30%{opacity:.65;transform:translateY(5px)}36%{opacity:.45;transform:translateY(10px)}42%{opacity:.25;transform:translateY(15px)}48%{opacity:0;transform:translateY(18px)}100%{opacity:0;transform:scale(.2)}}' +
      `@keyframes dd-crack{0%{opacity:1;transform:translateY(0)}1%{opacity:.8;transform:translateY(${f(-0.05 * H)}px)}2%{opacity:1;transform:translateY(${f(-0.1 * H)}px)}3%{opacity:.8;transform:translateY(${f(-0.15 * H)}px)}4%{opacity:1;transform:translateY(${f(-0.2 * H)}px)}5%{opacity:.8;transform:translateY(${f(-0.25 * H)}px)}6%{opacity:1;transform:translateY(${f(-0.3 * H)}px)}7%{opacity:.8;transform:translateY(${f(-0.35 * H)}px)}8%{opacity:0;transform:translateY(0)}100%{opacity:0;transform:translateY(0)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#ddSky)"/><g fill="${col(0.8, 0.85, 1)}">${stars}</g>${fireworks}` +
      farSide + street + houseR + strung(0.76, 0.1, 0.1, 0.0125, 0.1, 0.72, false) + strung(0.86, 0.17, 0.14, 0.019, 0.65, 0.86, true) +
      dancers + dragon + front + windowL + table + roof + watchers + plum + crackers +
      strung(0.955, 0.2, 0.19, 0.027, 0.3, 1, true) + lantern(XL(0.012), Y(0.652), 31, 3, 1) + lantern(XL(0.186), Y(0.652), 31, 8, 1) +
      `<rect width="${W}" height="${H}" fill="url(#ddCalm)"/>`,
  })
}
