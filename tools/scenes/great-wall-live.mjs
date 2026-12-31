// Great Wall Live's picture for wherever its shader (tools/shaders/great-wall-live.ts) does not
// play: the same dusk from the same measures, as flat shapes. The near watchtower with its red
// lanterns and the stepped walkway down from its door; the wall running from ridge to ridge and
// tower to tower into the haze, over red and gold trees; the far tower on its steep ridge in
// front of the rising moon; the twisted pine; and three cranes. Mist drifts, the lanterns waver,
// the cranes cross, and the signal fires light tower by tower, burn, and die down, all in steps
// on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

// As in the shader.
const MOON_X = 0.15
const MOON_Y = 0.725
const MOON_R = 0.088
const NEAR = 0.13
const HALF = 0.085
const FOOT = 0.3
const TOP = 0.62
const VANISH = 0.33
const WIDE = W / H
const POST = [
  [-0.13, 0, 0.085, 0.32],
  [-0.47, 1, 0.014, 0.036],
  [-0.8, 1, 0.012, 0.03],
  [0.45, 1, 0.012, 0.03],
  [0.15, 1, 0.02, 0.054],
  [0.56, 2, 0.008, 0.02],
  [-0.62, 2, 0.008, 0.02],
  [-0.33, 3, 0.005, 0.013],
  [0.72, 3, 0.005, 0.013],
]
const BOUGH = [
  [-0.05, -0.02, -0.03, 0.11, 0.021, 0.017],
  [-0.03, 0.11, 0.0, 0.21, 0.017, 0.014],
  [0.0, 0.21, -0.012, 0.3, 0.014, 0.012],
  [-0.012, 0.3, 0.022, 0.38, 0.012, 0.009],
  [0.022, 0.38, 0.016, 0.45, 0.009, 0.006],
  [0.0, 0.21, 0.055, 0.238, 0.008, 0.005],
  [0.055, 0.238, 0.105, 0.232, 0.005, 0.003],
  [-0.012, 0.3, -0.065, 0.328, 0.007, 0.005],
  [-0.065, 0.328, -0.115, 0.322, 0.005, 0.003],
  [0.022, 0.38, 0.075, 0.408, 0.006, 0.004],
  [0.075, 0.408, 0.122, 0.402, 0.004, 0.0025],
  [0.016, 0.45, -0.018, 0.488, 0.005, 0.0035],
  [-0.018, 0.488, -0.062, 0.492, 0.0035, 0.002],
  [0.016, 0.45, 0.048, 0.492, 0.004, 0.0025],
  [-0.03, 0.11, -0.075, 0.135, 0.006, 0.003],
  [0.016, 0.45, 0.01, 0.52, 0.004, 0.002],
]
const PAD = [
  [0.105, 0.24, 0.058, 0.017],
  [-0.115, 0.33, 0.052, 0.016],
  [0.125, 0.41, 0.052, 0.016],
  [-0.058, 0.499, 0.05, 0.016],
  [0.052, 0.499, 0.036, 0.013],
  [0.008, 0.527, 0.034, 0.012],
  [-0.082, 0.142, 0.04, 0.013],
  [0.045, 0.262, 0.03, 0.01],
]
// Across the whole window, from the sidebar's edge, and from the right edge: all in window heights.
const XA = (x) => x * H
const XL = (x) => 0.165 * W + x * H
const XR = (x) => W - x * H
const Y = (v) => H - v * H
const col = (r, g, b) => '#' + [r, g, b].map((c) => Math.round(255 * Math.min(1, Math.max(0, c))).toString(16).padStart(2, '0')).join('')
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const { sin, exp, sqrt } = Math
// The ridges, as the shader has them: each takes a place across the window (0 to 1).
const ridge = (left, right) => (u) => {
  const xl = (u - 0.165) * WIDE
  const xr = (1 - u) * WIDE
  return mix(left(xl), right(xr), smooth(0.42, 0.6, u))
}
const farA = ridge((x) => 0.43 + 0.03 * sin(x * 3.1 + 0.5) + 0.016 * sin(x * 7.3 + 1.9), (x) => 0.425 + 0.034 * sin(x * 2.7 + 2.2) + 0.015 * sin(x * 8.1 + 0.3))
const farB = ridge((x) => 0.385 + 0.045 * sin(x * 2.3 + 0.4) + 0.02 * sin(x * 6.1 + 0.9) + 0.007 * sin(x * 17), (x) => 0.385 + 0.045 * sin(x * 2.9 + 1) + 0.018 * sin(x * 6.7 + 2.7) + 0.007 * sin(x * 15 + 1))
const farC = ridge((x) => 0.335 + 0.05 * sin(x * 2 + 5.2) + 0.022 * sin(x * 5.3 + 1.1) + 0.007 * sin(x * 13.7), (x) => 0.335 + 0.045 * sin(x * 2.4 + 0.6) + 0.02 * sin(x * 5.9 + 0.4) + 0.007 * sin(x * 14.3 + 2))
const midD = ridge((x) => 0.225 + 0.3 * exp(-((x - 0.15) * (x - 0.15)) / 0.02) + 0.13 * exp(-((x - 0.36) * (x - 0.36)) / 0.03) + 0.1 * exp(-((x + 0.07) * (x + 0.07)) / 0.012) + 0.012 * sin(x * 11 + 0.7) + 0.006 * sin(x * 29 + 1), (x) => 0.25 + 0.035 * sin(x * 3.3 + 0.8) + 0.015 * sin(x * 8.7 + 2))
const nearE = ridge((x) => 0.13 + 0.045 * sin(x * 2.6 + 1.3) + 0.012 * sin(x * 9.1), (x) => 0.15 + 0.16 * exp(-((x - NEAR) * (x - NEAR)) / 0.035) + 0.012 * sin(x * 6 + 1))
const steep = (of, u) => (of(u + 0.0025) - of(u)) / (0.0025 * WIDE)

export default function scene() {
  const rnd = rng(0x9a11)
  const sheet = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more}/>`
  // A box in the shader's own measures as part of a path: `at` turns its x into points.
  const bit = (at, x0, x1, v0, v1) => {
    const a = at(x0)
    const b = at(x1)
    return `M${f(Math.min(a, b))} ${f(Y(v1))}h${f(Math.abs(b - a))}v${f((v1 - v0) * H)}h${f(-Math.abs(b - a))}z`
  }
  // A round-headed opening: middle x, half its width, foot, and where its head starts.
  const arch = (at, x, w, v0, vs) => {
    const c = at(x)
    const half = w * H
    return `M${f(c - half)} ${f(Y(v0))}V${f(Y(vs))}A${f(half)} ${f(half)} 0 0 1 ${f(c + half)} ${f(Y(vs))}V${f(Y(v0))}z`
  }
  // A limb that thins from one end to the other, wound one way so many can share a path.
  const taper = (ax, ay, ra, bx, by, rb) => {
    const len = Math.hypot(bx - ax, by - ay) || 1
    const nx = -(by - ay) / len
    const ny = (bx - ax) / len
    const round = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 1 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 1 ${f(-2 * r)} 0z`
    const quad = [[ax + nx * ra, ay + ny * ra], [bx + nx * rb, by + ny * rb], [bx - nx * rb, by - ny * rb], [ax - nx * ra, ay - ny * ra]]
    const turn = quad.reduce((s, q, i) => s + q[0] * quad[(i + 1) % 4][1] - quad[(i + 1) % 4][0] * q[1], 0)
    const pts = turn < 0 ? quad.reverse() : quad
    return `M${pts.map((q) => `${f(q[0])} ${f(q[1])}`).join('L')}z` + round(ax, ay, ra) + round(bx, by, rb)
  }
  // A ridge as a filled shape down to the foot of the window, and the line `lift` above it.
  const STEP = 0.008
  const hillD = (of, lift = () => 0) => {
    let d = `M0 ${H}`
    for (let u = 0; u <= 1.0001; u += STEP) d += `L${f(u * W)} ${f(Y(of(u) + lift(u)))}`
    return d + `L${W} ${H}z`
  }
  const lineD = (of, lift, from = 0, to = 1) => {
    let d = ''
    for (let u = from; u <= to + 0.0001; u += STEP) d += `${d ? 'L' : 'M'}${f(u * W)} ${f(Y(of(u) + lift(u)))}`
    return d
  }

  // Stars, away from the moon, the moon with its gray seas, and thin cloud lit from under.
  let stars = ''
  for (let i = 0; i < 80; i++) {
    const x = rnd() * W
    const y = rnd() * H * 0.42
    if (Math.hypot(x - XL(MOON_X), y - Y(MOON_Y)) < 0.2 * H) continue
    stars += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.7 + rnd() * 0.9)}" opacity="${f(0.3 + 0.6 * rnd())}"/>`
  }
  const moon =
    `<circle cx="${f(XL(MOON_X))}" cy="${f(Y(MOON_Y))}" r="${f(0.36 * H)}" fill="url(#gwAir)"/>` +
    `<circle cx="${f(XL(MOON_X))}" cy="${f(Y(MOON_Y))}" r="${f(MOON_R * H)}" fill="url(#gwMoon)"/>` +
    `<g fill="${col(0.86, 0.75, 0.58)}" opacity=".5"><ellipse cx="${f(XL(MOON_X - 0.024))}" cy="${f(Y(MOON_Y + 0.022))}" rx="28" ry="18"/><ellipse cx="${f(XL(MOON_X + 0.033))}" cy="${f(Y(MOON_Y - 0.014))}" rx="22" ry="29"/><ellipse cx="${f(XL(MOON_X - 0.006))}" cy="${f(Y(MOON_Y - 0.044))}" rx="26" ry="12"/></g>`
  let clouds = ''
  for (let i = 0; i < 6; i++) clouds += `<ellipse cx="${f(rnd() * W)}" cy="${f(Y(0.47 + rnd() * 0.2))}" rx="${f((0.14 + rnd() * 0.2) * H)}" ry="${f((0.006 + rnd() * 0.008) * H)}" fill="${col(1, 0.52, 0.38)}" opacity="${f(0.1 + 0.12 * rnd())}"/>`

  // The wall along a ridge: a band, taller where the ridge is steep, with a dashed line of
  // battlements along its top.
  const wall = (of, tall, face, rimColor, dash, from = 0, to = 1) => {
    const lift = (u) => tall * sqrt(1 + steep(of, u) ** 2)
    let d = lineD(of, (u) => 0.74 * lift(u), from, to)
    for (let u = to; u >= from - 0.0001; u -= STEP) d += `L${f(u * W)} ${f(Y(of(u) - 0.004))}`
    return sheet(d + 'z', face) + `<path d="${lineD(of, (u) => 0.87 * lift(u), from, to)}" fill="none" stroke="${rimColor}" stroke-width="${f(0.3 * tall * H)}" stroke-dasharray="${dash}"/>`
  }

  // Tree tops down a slope, in staggered rows, in four colors.
  const crowns = (of, cw, depth, light, top = 0) => {
    const out = ['', '', '', '']
    for (let row = 0; row * cw * 0.8 < 0.62; row++) {
      for (let i = -1; i * cw < WIDE + cw; i++) {
        const x = (i + 0.5 * (row % 2) + 0.3 * (rnd() - 0.5)) * cw
        const v = (row + 0.5 + 0.3 * (rnd() - 0.5)) * cw * 0.8
        const u = x / WIDE
        const pick = Math.floor(rnd() * 4)
        const r = (0.5 + 0.16 * rnd()) * cw * H
        const crest = of(Math.min(1, Math.max(0, u)))
        if (v > crest - 0.004 + top || v < crest - depth) continue
        out[pick] += `<circle cx="${Math.round(XA(x))}" cy="${Math.round(Y(v))}" r="${Math.round(r)}"/>`
      }
    }
    const west = (k) => k * light
    return (
      `<g fill="${col(west(0.78), west(0.15), west(0.1))}">${out[0]}</g><g fill="${col(west(0.95), west(0.42), west(0.1))}">${out[1]}</g>` +
      `<g fill="${col(west(0.98), west(0.68), west(0.2))}">${out[2]}</g><g fill="${col(west(0.2), west(0.3), west(0.18))}">${out[3]}</g>`
    )
  }

  // The far towers, each on its ridge: a block with battlements and lit windows. The ones on
  // the middle ridge are drawn after it; the others before the ridge in front of them.
  const towerAt = (k) => {
    const [x, on, hw, tall] = POST[k]
    const u = x > 0 ? 0.165 + x / WIDE : 1 + x / WIDE
    const base = on === 1 ? midD(u) : on === 2 ? farC(u) : farB(u)
    return { cx: u * W, base, hw, tall, on }
  }
  const tower = (k) => {
    const { cx, base, hw, tall, on } = towerAt(k)
    const tone = on === 1 ? 1 : on === 2 ? 1.7 : 2.6
    const at = (x) => cx + x * H
    let d = bit(at, -hw, hw, base - 0.012, base + tall)
    for (const m of [-0.667, 0, 0.667]) d += bit(at, (m - 0.2) * hw, (m + 0.2) * hw, base + tall - 0.001, base + tall + 0.3 * hw)
    const panes = on === 1 ? arch(at, -0.42 * hw, 0.2 * hw, base + 0.52 * tall, base + 0.68 * tall) + arch(at, 0.42 * hw, 0.2 * hw, base + 0.52 * tall, base + 0.68 * tall) : arch(at, 0, 0.3 * hw, base + 0.45 * tall, base + 0.62 * tall)
    return sheet(d, col(0.12 * tone, 0.105 * tone, 0.19 * tone)) + `<g style="animation:gw-waver ${onTick(1.9 + 0.4 * k)}s steps(${Math.round(onTick(1.9 + 0.4 * k) * 10)},end) infinite alternate">${sheet(panes, col(1, 0.66, 0.3))}</g>`
  }
  const slopes =
    sheet(hillD(nearE, (u) => 0.03 * smooth(0.66, 0.34, (1 - u) * WIDE) * ((1 - u) * WIDE > NEAR + HALF ? 1 : 0)), col(0.17, 0.15, 0.27)) +
    sheet(hillD(nearE), col(0.045, 0.04, 0.085)) + crowns(nearE, 0.042, 0.3, 0.5, 0.008)

  // The walkway down from the tower's door: stone steps between two parapets with battlements,
  // drawn the way it narrows with distance.
  const edge = (t) => 0.036 + 0.75 * (t - 0.03)
  const mid = (t) => NEAR + 0.45 * (t - 0.03) * sqrt(Math.max(0, t - 0.03))
  const at = (t, side, out) => `${f(XR(mid(t) + side * (edge(t) + out * 0.3 * edge(t))))} ${f(Y(VANISH - t))}`
  let floor = `M${at(0.03, 1, 0)}`
  for (let t = 0.05; t <= 0.34; t += 0.02) floor += `L${at(t, 1, 0)}`
  for (let t = 0.33; t >= 0.03; t -= 0.02) floor += `L${at(t, -1, 0)}`
  let rows = ''
  for (let away = 3.5; away < 33; away += away < 12 ? 0.5 : 1.5) rows += `M${at(1 / away, 1, 0)}L${at(1 / away, -1, 0)}`
  const parapet = (side) => {
    let d = ''
    for (let i = 2; (i + 1) * 1.2 <= 33.3; i++) {
      const t0 = Math.min(0.335, 1 / (i * 1.2))
      const t1 = 1 / (i * 1.2 + 0.72)
      const t2 = 1 / ((i + 1) * 1.2)
      d += `M${at(t0, side, 0)}L${at(t0, side, 1)}L${at(t1, side, 1)}L${at(t1, side, 0)}z` + `M${at(t1, side, 0)}L${at(t1, side, 0.62)}L${at(t2, side, 0.62)}L${at(t2, side, 0)}z`
    }
    return d
  }
  const walkway =
    sheet(floor + 'z', 'url(#gwSteps)') + `<path d="${rows}" stroke="${col(0.08, 0.07, 0.12)}" stroke-width="2.2" opacity=".7"/>` +
    sheet(parapet(1), col(0.34, 0.21, 0.22)) + sheet(parapet(-1), col(0.15, 0.16, 0.28)) +
    `<ellipse cx="${f(XR(NEAR))}" cy="${f(Y(FOOT - 0.012))}" rx="${f(0.07 * H)}" ry="${f(0.035 * H)}" fill="url(#gwWarm)"/>`

  // The near watchtower: its moonward side, its front in gray brick over a foot of bigger
  // stones, two bands of stone, battlements, the iron basket for the signal fire, three arched
  // windows with red lanterns in the outer two, and the door.
  const M = (m) => XR(NEAR + m)
  const half = (v) => mix(HALF, HALF - 0.008, (v - FOOT) / (TOP - FOOT))
  let courses = ''
  for (let v = FOOT + 0.087; v < TOP - 0.01; v += 0.012) courses += `M${f(M(half(v)))} ${f(Y(v))}H${f(M(-half(v)))}`
  let stones = ''
  for (let v = FOOT + 0.025; v < FOOT + 0.08; v += 0.025) stones += `M${f(M(half(v)))} ${f(Y(v))}H${f(M(-half(v)))}`
  let merlons = ''
  let slits = ''
  for (let i = -2; i <= 2; i++) {
    merlons += bit(M, i * 0.0325 - 0.0107, i * 0.0325 + 0.0107, TOP + 0.002, TOP + 0.038)
    slits += bit(M, i * 0.0325 - 0.0018, i * 0.0325 + 0.0018, TOP + 0.012, TOP + 0.027)
  }
  const lantern = (cx, cy, big, i) =>
    `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(big * 4.2)}" fill="url(#gwRed)" style="animation:gw-waver ${onTick(1.7 + 0.3 * i)}s steps(${Math.round(onTick(1.7 + 0.3 * i) * 10)},end) infinite alternate"/>` +
    `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(big * 0.79)}" ry="${f(big)}" fill="url(#gwPaper)"/>` +
    `<path d="M${f(cx - big * 0.4)} ${f(cy - big * 1.05)}h${f(big * 0.8)}M${f(cx - big * 0.4)} ${f(cy + big * 1.05)}h${f(big * 0.8)}" stroke="${col(0.95, 0.72, 0.3)}" stroke-width="${f(Math.max(1.2, big * 0.22))}"/>`
  const front =
    `<path d="M${f(M(HALF))} ${f(Y(FOOT - 0.004))}L${f(M(HALF + 0.04))} ${f(Y(FOOT + 0.018))}V${f(Y(TOP - 0.012))}L${f(M(HALF - 0.008))} ${f(Y(TOP))}z" fill="${col(0.21, 0.225, 0.345)}"/>` +
    sheet(arch(M, HALF + 0.016, 0.006, 0.525, 0.56), col(0.04, 0.035, 0.07)) +
    `<path d="M${f(M(HALF))} ${f(Y(FOOT - 0.004))}L${f(M(HALF - 0.008))} ${f(Y(TOP))}H${f(M(-HALF + 0.008))}L${f(M(-HALF))} ${f(Y(FOOT - 0.004))}z" fill="url(#gwBrick)"/>` +
    `<path d="M${f(M(HALF))} ${f(Y(FOOT - 0.004))}L${f(M(half(FOOT + 0.075)))} ${f(Y(FOOT + 0.075))}H${f(M(-half(FOOT + 0.075)))}L${f(M(-HALF))} ${f(Y(FOOT - 0.004))}z" fill="url(#gwStone)"/>` +
    `<path d="${courses}" stroke="${col(0.1, 0.1, 0.17)}" stroke-width="2" opacity=".55"/><path d="${stones}" stroke="${col(0.1, 0.1, 0.17)}" stroke-width="3" opacity=".6"/>` +
    `<path d="M${f(M(-HALF))} ${f(Y(FOOT - 0.004))}L${f(M(-HALF + 0.008))} ${f(Y(TOP))}" stroke="${col(1, 0.52, 0.3)}" stroke-width="5" opacity=".55"/>` +
    sheet(bit(M, -half(0.494) - 0.003, half(0.494) + 0.003, 0.49, 0.498) + bit(M, -HALF + 0.003, HALF - 0.003, TOP - 0.007, TOP + 0.004), 'url(#gwBand)') +
    sheet(merlons, 'url(#gwBrick)') + sheet(slits, col(0.04, 0.035, 0.07)) +
    `<path d="M${f(M(0.0205))} ${f(Y(TOP + 0.057))}H${f(M(-0.0205))}L${f(M(-0.012))} ${f(Y(TOP + 0.04))}H${f(M(0.012))}zM${f(M(0.012))} ${f(Y(TOP + 0.042))}V${f(Y(TOP + 0.004))}M${f(M(0))} ${f(Y(TOP + 0.042))}V${f(Y(TOP + 0.004))}M${f(M(-0.012))} ${f(Y(TOP + 0.042))}V${f(Y(TOP + 0.004))}" fill="${col(0.035, 0.03, 0.055)}" stroke="${col(0.035, 0.03, 0.055)}" stroke-width="3.2"/>` +
    sheet([-0.05, 0, 0.05].map((m) => arch(M, m, 0.018, 0.5155, 0.566)).join(''), col(0.34, 0.34, 0.48)) +
    sheet([-0.05, 0, 0.05].map((m) => arch(M, m, 0.0135, 0.52, 0.566)).join(''), col(0.045, 0.035, 0.07)) +
    [-0.05, 0.05].map((m, i) => `<path d="M${f(M(m))} ${f(Y(0.58))}V${f(Y(0.556))}" stroke="${col(0.1, 0.05, 0.05)}" stroke-width="1.4"/>` + lantern(M(m), Y(0.547), 0.0112 * H, i)).join('') +
    sheet(arch(M, 0, 0.03, FOOT - 0.004, FOOT + 0.058), col(0.36, 0.36, 0.5)) + sheet(arch(M, 0, 0.024, FOOT - 0.004, FOOT + 0.058), 'url(#gwDoor)')
  // Red lanterns on posts along the left parapet, smaller with distance.
  let posts = ''
  ;[0.215, 0.128, 0.083, 0.056].forEach((t, i) => {
    const big = t * 0.1 * H
    const cx = XR(mid(t) + edge(t) * 1.24)
    const cy = Y(VANISH - t + edge(t) * 0.22) - 2.2 * big
    posts += `<path d="M${f(cx)} ${f(cy + big)}v${f(big * 1.2)}" stroke="${col(0.05, 0.04, 0.07)}" stroke-width="${f(Math.max(1.2, big * 0.18))}"/>` + lantern(cx, cy, big, i + 2)
  })

  // The twisted pine in the near corner, with flat pads of needles.
  let barkD = ''
  let lightD = ''
  for (const [ax, ay, bx, by, ra, rb] of BOUGH) {
    barkD += taper(XL(ax), Y(ay), ra * H, XL(bx), Y(by), rb * H)
    if (ra > 0.008) lightD += taper(XL(ax) + ra * H * 0.5, Y(ay), ra * H * 0.3, XL(bx) + rb * H * 0.5, Y(by), rb * H * 0.3)
  }
  let pads = ''
  let tops = ''
  for (const [x, y, rx, ry] of PAD) {
    pads += `<path d="M${f(XL(x - rx))} ${f(Y(y))}A${f(rx * H)} ${f(ry * H * 1.35)} 0 0 1 ${f(XL(x + rx))} ${f(Y(y))}A${f(rx * H)} ${f(ry * H * 0.62)} 0 0 1 ${f(XL(x - rx))} ${f(Y(y))}z"/>`
    tops += `<path d="M${f(XL(x - rx * 0.8))} ${f(Y(y + ry * 0.55))}Q${f(XL(x))} ${f(Y(y + ry * 1.5))} ${f(XL(x + rx * 0.8))} ${f(Y(y + ry * 0.55))}"/>`
  }
  const pine =
    sheet(barkD, col(0.03, 0.024, 0.04)) + sheet(lightD, col(0.15, 0.12, 0.15), ' opacity=".8"') +
    `<g fill="${col(0.03, 0.065, 0.065)}">${pads}</g><g fill="none" stroke="${col(0.09, 0.18, 0.16)}" stroke-width="3">${tops}</g>`

  // Mist lying in the valleys, in two sheets that drift.
  const mistBand = (v, tall, seconds, opacity) => {
    let out = ''
    for (let i = 0; i < 7; i++) out += `<ellipse cx="${f(rnd() * W * 1.2 - 0.1 * W)}" cy="${f(Y(v + (rnd() - 0.5) * 0.03))}" rx="${f((0.18 + 0.2 * rnd()) * H)}" ry="${f(tall * H * (0.6 + 0.6 * rnd()))}"/>`
    return `<g fill="url(#gwHaze)" opacity="${opacity}" style="animation:gw-drift ${onTick(seconds)}s steps(${Math.round(onTick(seconds) * 10)},end) infinite alternate">${out}</g>`
  }
  const mist = mistBand(0.275, 0.03, 80, 0.55) + mistBand(0.2, 0.028, 110, 0.4)

  // Three cranes crossing in front of the moon, wings up and wings down by turns.
  const crane = (x, y, lift) => {
    const P = (px, py) => [XL(x + px), Y(y + py)]
    const part = (ax, ay, ra, bx, by, rb) => taper(...P(ax, ay), ra * H, ...P(bx, by), rb * H)
    const wing = 0.004 + 0.02 * lift
    return (
      part(-0.012, 0, 0.0042, 0.011, 0.002, 0.0034) + part(0.011, 0.002, 0.0022, 0.034, 0.006, 0.0012) + part(0.034, 0.006, 0.001, 0.042, 0.005, 0.0004) + part(-0.012, 0, 0.0015, -0.04, -0.004, 0.0006) +
      part(0.001, 0.002, 0.005, -0.006, 0.002 + 0.55 * wing, 0.004) + part(-0.006, 0.002 + 0.55 * wing, 0.004, -0.02, 0.002 + wing, 0.0008)
    )
  }
  const flock = (lift) => [0, 1, 2].map((i) => crane(-i * 0.062, 0.845 - 0.026 * i, lift)).join('')
  const cranes =
    `<g fill="${col(0.4, 0.4, 0.52)}" style="animation:gw-cross ${onTick(54)}s steps(540,end) infinite">` +
    `<path d="${flock(1)}" style="animation:gw-up ${onTick(1.4)}s steps(1,end) infinite"/><path d="${flock(-0.8)}" style="animation:gw-down ${onTick(1.4)}s steps(1,end) infinite"/></g>`

  // The signal fires. Each lights a little after the one before it, burns, and dies down; with
  // motion off they all burn.
  const fireAt = (k) => {
    if (k === 0) return { x: XR(NEAR), y: Y(TOP + 0.054), big: 0.03 * H, tall: 2.7, fat: 0.74 }
    const { cx, base, hw, tall } = towerAt(k)
    return { x: cx, y: Y(base + tall + 0.3 * hw), big: hw * 1.2 * H, tall: 2, fat: 0.95 }
  }
  const fire = (k) => {
    const { x, y, big, tall, fat } = fireAt(k)
    const h = big * tall
    const w = big * fat * 0.62
    const flame = (s, lean) => `M${f(x - w * s)} ${f(y - h * 0.16)}Q${f(x - w * s * 1.1)} ${f(y - h * 0.5 * s)} ${f(x + lean * w)} ${f(y - h * s)}Q${f(x + w * s * 1.1)} ${f(y - h * 0.5 * s)} ${f(x + w * s)} ${f(y - h * 0.16)}Q${f(x)} ${f(y + h * 0.08)} ${f(x - w * s)} ${f(y - h * 0.16)}z`
    return (
      `<g style="animation:gw-fire ${onTick(60)}s steps(1,end) ${onTick(k * 0.9)}s infinite backwards">` +
      `<circle cx="${f(x)}" cy="${f(y - h * 0.35)}" r="${f(big * 9)}" fill="url(#gwFire)"/>` +
      `<g style="transform-origin:${f(x)}px ${f(y)}px;animation:gw-lick ${onTick(0.8)}s steps(8,end) -${onTick(k * 0.3)}s infinite alternate">${sheet(flame(1, 0.3), col(1, 0.5, 0.1))}${sheet(flame(0.55, 0.15), col(1, 0.9, 0.58))}</g></g>`
    )
  }
  const order = (on) => POST.map((p, k) => (k > 0 && p[1] === on ? tower(k) + fire(k) : '')).join('')

  return svgDoc({
    defs:
      `<linearGradient id="gwSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.02, 0.03, 0.11)}"/><stop offset=".18" stop-color="${col(0.07, 0.07, 0.22)}"/><stop offset=".36" stop-color="${col(0.28, 0.15, 0.38)}"/><stop offset=".5" stop-color="${col(0.62, 0.24, 0.33)}"/><stop offset=".62" stop-color="${col(0.96, 0.45, 0.17)}"/><stop offset="1" stop-color="${col(0.96, 0.45, 0.17)}"/></linearGradient>` +
      `<linearGradient id="gwCool"><stop offset="0" stop-color="${col(0.05, 0.07, 0.22)}" stop-opacity=".5"/><stop offset=".55" stop-color="${col(0.05, 0.07, 0.22)}" stop-opacity="0"/></linearGradient>` +
      `<radialGradient id="gwAir"><stop offset="0" stop-color="${col(1, 0.88, 0.66)}" stop-opacity=".5"/><stop offset=".35" stop-color="${col(1, 0.88, 0.66)}" stop-opacity=".24"/><stop offset="1" stop-color="${col(1, 0.88, 0.66)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="gwMoon"><stop offset="0" stop-color="${col(1, 0.95, 0.82)}"/><stop offset="1" stop-color="${col(0.86, 0.79, 0.64)}"/></radialGradient>` +
      `<linearGradient id="gwA" x1="0" y1="${f(Y(0.47))}" x2="0" y2="${f(Y(0.34))}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${col(0.5, 0.25, 0.32)}"/><stop offset="1" stop-color="${col(0.72, 0.38, 0.36)}"/></linearGradient>` +
      `<linearGradient id="gwB" x1="0" y1="${f(Y(0.43))}" x2="0" y2="${f(Y(0.3))}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${col(0.32, 0.19, 0.36)}"/><stop offset="1" stop-color="${col(0.5, 0.3, 0.42)}"/></linearGradient>` +
      `<linearGradient id="gwC" x1="0" y1="${f(Y(0.38))}" x2="0" y2="${f(Y(0.24))}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${col(0.19, 0.135, 0.32)}"/><stop offset="1" stop-color="${col(0.35, 0.25, 0.43)}"/></linearGradient>` +
      `<linearGradient id="gwD" x1="0" y1="${f(Y(0.4))}" x2="0" y2="${f(Y(0.12))}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${col(0.07, 0.06, 0.14)}"/><stop offset="1" stop-color="${col(0.2, 0.16, 0.31)}"/></linearGradient>` +
      `<linearGradient id="gwMist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.24, 0.19, 0.36)}" stop-opacity="0"/><stop offset=".55" stop-color="${col(0.24, 0.19, 0.36)}" stop-opacity=".7"/><stop offset="1" stop-color="${col(0.2, 0.16, 0.3)}" stop-opacity=".8"/></linearGradient>` +
      `<radialGradient id="gwHaze"><stop offset="0" stop-color="${col(0.56, 0.5, 0.68)}" stop-opacity=".7"/><stop offset="1" stop-color="${col(0.56, 0.5, 0.68)}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="gwSteps" x1="0" y1="${f(Y(FOOT))}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${col(0.34, 0.27, 0.3)}"/><stop offset=".3" stop-color="${col(0.25, 0.22, 0.3)}"/><stop offset="1" stop-color="${col(0.16, 0.14, 0.2)}"/></linearGradient>` +
      `<linearGradient id="gwBrick" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${col(0.12, 0.115, 0.19)}"/><stop offset="1" stop-color="${col(0.24, 0.24, 0.36)}"/></linearGradient>` +
      `<linearGradient id="gwStone" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${col(0.19, 0.18, 0.26)}"/><stop offset="1" stop-color="${col(0.33, 0.32, 0.44)}"/></linearGradient>` +
      `<linearGradient id="gwBand" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${col(0.22, 0.21, 0.3)}"/><stop offset="1" stop-color="${col(0.4, 0.4, 0.54)}"/></linearGradient>` +
      `<linearGradient id="gwDoor" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${col(0.95, 0.52, 0.2)}"/><stop offset="1" stop-color="${col(0.2, 0.07, 0.05)}"/></linearGradient>` +
      `<radialGradient id="gwWarm"><stop offset="0" stop-color="${col(1, 0.56, 0.22)}" stop-opacity=".5"/><stop offset="1" stop-color="${col(1, 0.56, 0.22)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="gwRed"><stop offset="0" stop-color="${col(1, 0.34, 0.14)}" stop-opacity=".5"/><stop offset="1" stop-color="${col(1, 0.34, 0.14)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="gwPaper"><stop offset="0" stop-color="${col(1, 0.56, 0.26)}"/><stop offset="1" stop-color="${col(0.84, 0.1, 0.06)}"/></radialGradient>` +
      `<radialGradient id="gwFire"><stop offset="0" stop-color="${col(1, 0.5, 0.13)}" stop-opacity=".62"/><stop offset=".3" stop-color="${col(1, 0.5, 0.13)}" stop-opacity=".22"/><stop offset="1" stop-color="${col(1, 0.5, 0.13)}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="gwCalm"><stop offset=".14" stop-color="#05040c" stop-opacity=".5"/><stop offset=".2" stop-color="#05040c" stop-opacity="0"/><stop offset=".26" stop-color="#05040c" stop-opacity="0"/><stop offset=".41" stop-color="#05040c" stop-opacity=".72"/><stop offset=".8" stop-color="#05040c" stop-opacity=".72"/><stop offset=".875" stop-color="#05040c" stop-opacity="0"/></linearGradient>`,
    css:
      '@keyframes gw-waver{0%{opacity:1}100%{opacity:.82}}' +
      '@keyframes gw-drift{0%{transform:translateX(-90px)}100%{transform:translateX(90px)}}' +
      `@keyframes gw-cross{0%{transform:translate(${f(-0.3 * H)}px,${f(0.02 * H)}px)}100%{transform:translate(${f(0.9 * H)}px,${f(-0.03 * H)}px)}}` +
      '@keyframes gw-up{0%{opacity:1}50%{opacity:0}100%{opacity:0}}@keyframes gw-down{0%{opacity:0}50%{opacity:1}100%{opacity:1}}' +
      '@keyframes gw-fire{0%{opacity:0}1%{opacity:1}30%{opacity:.8}32%{opacity:.6}34%{opacity:.4}36%{opacity:.2}38%{opacity:0}100%{opacity:0}}' +
      '@keyframes gw-lick{0%{transform:scale(1,1) skewX(-5deg)}100%{transform:scale(.9,1.1) skewX(6deg)}}',
    body:
      `<rect width="${W}" height="${H}" fill="url(#gwSky)"/><rect width="${W}" height="${f(0.62 * H)}" fill="url(#gwCool)"/><g fill="${col(0.85, 0.86, 1)}">${stars}</g>${clouds}${moon}` +
      sheet(hillD(farA), 'url(#gwA)') + `<path d="${lineD(farB, () => 0.0022)}" fill="none" stroke="${col(0.5, 0.31, 0.43)}" stroke-width="4"/>` + order(3) + sheet(hillD(farB), 'url(#gwB)') +
      wall(farC, 0.0075, col(0.28, 0.21, 0.37), col(0.62, 0.42, 0.45), '4.2 3.3') + order(2) + sheet(hillD(farC), 'url(#gwC)') +
      wall(midD, 0.017, col(0.24, 0.22, 0.37), col(0.74, 0.56, 0.54), '7 5.5') + order(1) + sheet(hillD(midD), 'url(#gwD)') +
      `<g opacity=".9">${crowns(midD, 0.027, 0.27, 0.26)}</g><rect y="${f(Y(0.36))}" width="${W}" height="${f(0.36 * H)}" fill="url(#gwMist)"/>` +
      mist + cranes + slopes + walkway + front + posts + fire(0) + pine +
      `<rect width="${W}" height="${H}" fill="url(#gwCalm)"/>`,
  })
}
