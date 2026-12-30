// Gothic Snowfall Live's picture for wherever its shader (tools/shaders/gothic-snowfall-live.ts)
// does not play: the same winter night from the same measures, as flat shapes. The cathedral's
// west front with its two spires, lit lancets, rose window, and great door; the nave running back
// from it; the bare tree in front of the moon with three ravens on its limbs; the iron fence, the
// lamp, and far roofs under snow. Snow falls in three sheets, thin cloud drifts past the moon, and
// the lit glass wavers, all in steps on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'
import { PERCHES, pieces } from './_gothic-tree.mjs'

// As in the shader.
const GROUND = 0.085
const MOON_X = 0.105
const MOON_Y = 0.74
const MOON_R = 0.08
const LAMP_X = 0.203
const LAMP_Y = 0.353
const FRONT = 0.128
const BAY = 0.04
const TOWER = 0.078
const HALF = 0.038
const EAVES = 0.74
const TIP = 0.955
const GABLE = 0.548
const PEAK = 0.662
const ROSE_Y = 0.462
const ROSE_R = 0.034
const WIDE = W / H
// Across the whole window, from the sidebar's edge, and from the right edge: all in window heights.
const XA = (x) => x * H
const XL = (x) => 0.165 * W + x * H
const XR = (x) => W - x * H
const Y = (v) => H - v * H
const col = (r, g, b) => '#' + [r, g, b].map((c) => Math.round(255 * Math.min(1, Math.max(0, c))).toString(16).padStart(2, '0')).join('')
const SNOW = col(0.64, 0.74, 0.95)
const SHADE = col(0.4, 0.5, 0.76)
const AMBER = col(1, 0.74, 0.38)
const IRON = col(0.012, 0.017, 0.034)

export default function scene() {
  const rnd = rng(0x607c)
  // A box given in the shader's own measures: `at` turns its x into points.
  const box = (at, x0, x1, v0, v1, fill, more = '') => {
    const a = at(x0)
    const b = at(x1)
    return `<rect x="${f(Math.min(a, b))}" y="${f(Y(v1))}" width="${f(Math.abs(b - a))}" height="${f((v1 - v0) * H)}" fill="${fill}"${more}/>`
  }
  // The same box as part of a path, so many of one color can share an element.
  const bit = (at, x0, x1, v0, v1) => {
    const a = at(x0)
    const b = at(x1)
    return `M${f(Math.min(a, b))} ${f(Y(v1))}h${f(Math.abs(b - a))}v${f((v1 - v0) * H)}h${f(-Math.abs(b - a))}z`
  }
  const sheet = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more}/>`
  // A pointed opening as the shader's `arch` cuts it: middle x, half its width, foot, springing,
  // and how pointed it is.
  const arch = (at, x, w, v0, vs, k) => {
    const c = at(x)
    const half = w * H
    const tip = Y(vs + w * Math.sqrt(2 * k - 1))
    return `M${f(c - half)} ${f(Y(v0))}V${f(Y(vs))}A${f(k * half)} ${f(k * half)} 0 0 1 ${f(c)} ${f(tip)}A${f(k * half)} ${f(k * half)} 0 0 1 ${f(c + half)} ${f(Y(vs))}V${f(Y(v0))}z`
  }
  // A limb that thins from one end to the other, as a four-sided piece and a round at each end,
  // all wound the same way so that they can share one path.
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

  // Stars, away from the moon.
  let stars = ''
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W
    const y = rnd() * H * 0.72
    if (Math.hypot(x - XL(MOON_X), y - Y(MOON_Y)) < 0.2 * H) continue
    stars += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.7 + rnd() * 0.9)}" opacity="${f(0.3 + 0.6 * rnd())}"/>`
  }
  // The moon, with its gray seas, and thin cloud that drifts past it.
  const moon =
    `<circle cx="${f(XL(MOON_X))}" cy="${f(Y(MOON_Y))}" r="${f(0.36 * H)}" fill="url(#gsAir)"/>` +
    `<circle cx="${f(XL(MOON_X))}" cy="${f(Y(MOON_Y))}" r="${f(MOON_R * H)}" fill="url(#gsMoon)"/>` +
    `<g fill="${col(0.6, 0.67, 0.82)}" opacity=".5"><ellipse cx="${f(XL(MOON_X - 0.022))}" cy="${f(Y(MOON_Y + 0.02))}" rx="26" ry="17"/><ellipse cx="${f(XL(MOON_X + 0.03))}" cy="${f(Y(MOON_Y - 0.012))}" rx="20" ry="27"/><ellipse cx="${f(XL(MOON_X - 0.005))}" cy="${f(Y(MOON_Y - 0.04))}" rx="24" ry="11"/></g>`
  let clouds = ''
  for (let i = 0; i < 7; i++) {
    const x = XL(MOON_X) + (rnd() - 0.42) * 0.9 * H
    const v = 0.5 + rnd() * 0.42
    const near = Math.exp(-(((x - XL(MOON_X)) / H) ** 2 + (v - MOON_Y) ** 2) / 0.05)
    clouds += `<ellipse cx="${f(x)}" cy="${f(Y(v))}" rx="${f((0.1 + rnd() * 0.16) * H)}" ry="${f((0.008 + rnd() * 0.012) * H)}" fill="${col(0.07 + 0.49 * near, 0.1 + 0.56 * near, 0.19 + 0.67 * near)}" opacity="${f(0.16 + 0.22 * near)}"/>`
  }

  // Far roofs and small spires in two rows, the nearer with a few lit windows, all under snow.
  let farD = ''
  let farSnowD = ''
  for (let i = -1; i * 0.052 < WIDE; i++) {
    const x = i * 0.052
    const wall = 0.166 + 0.045 * rnd()
    const pitch = rnd() > 0.25 ? 0.042 : 0.012
    farD += `M${f(XA(x))} ${f(Y(GROUND))}V${f(Y(wall))}L${f(XA(x + 0.026))} ${f(Y(wall + pitch))}L${f(XA(x + 0.052))} ${f(Y(wall))}V${f(Y(GROUND))}z`
    farSnowD += `M${f(XA(x))} ${f(Y(wall))}L${f(XA(x + 0.026))} ${f(Y(wall + pitch))}L${f(XA(x + 0.052))} ${f(Y(wall))}v8L${f(XA(x + 0.026))} ${f(Y(wall + pitch) + 8)}L${f(XA(x))} ${f(Y(wall) + 8)}z`
    if (rnd() > 0.82) farD += `M${f(XA(x + 0.0196))} ${f(Y(wall))}L${f(XA(x + 0.026))} ${f(Y(wall + 0.15))}L${f(XA(x + 0.0324))} ${f(Y(wall))}z`
  }
  let nearD = ''
  let nearSnowD = ''
  let panesD = ''
  for (let i = -1; i * 0.083 < WIDE; i++) {
    const x = i * 0.083
    const wall = 0.13 + 0.045 * rnd()
    if (rnd() > 0.4) {
      nearD += `M${f(XA(x))} ${f(Y(GROUND))}V${f(Y(wall))}L${f(XA(x + 0.0415))} ${f(Y(wall + 0.06))}L${f(XA(x + 0.083))} ${f(Y(wall))}V${f(Y(GROUND))}z`
      nearSnowD += `M${f(XA(x))} ${f(Y(wall))}L${f(XA(x + 0.0415))} ${f(Y(wall + 0.06))}L${f(XA(x + 0.083))} ${f(Y(wall))}v9.5L${f(XA(x + 0.0415))} ${f(Y(wall + 0.06) + 9.5)}L${f(XA(x))} ${f(Y(wall) + 9.5)}z`
    } else {
      nearD += bit(XA, x, x + 0.083, GROUND, wall) + bit(XA, x + 0.0066, x + 0.0764, wall, wall + 0.034)
      nearSnowD += bit(XA, x + 0.0066, x + 0.0764, wall + 0.0245, wall + 0.034)
    }
    for (let k = 0; k < 5; k++) for (let j = 0; (j + 1) * 0.019 + 0.092 < wall - 0.004; j++) if (rnd() > 0.7 && k > 0 && k < 4) panesD += bit(XA, x + (k + 0.3) * 0.0166, x + (k + 0.7) * 0.0166, 0.092 + (j + 0.25) * 0.019, 0.092 + (j + 0.75) * 0.019)
  }
  const town = sheet(farD, col(0.062, 0.1, 0.205)) + sheet(farSnowD, col(0.2, 0.28, 0.48)) + sheet(nearD, col(0.03, 0.044, 0.09)) + sheet(nearSnowD, col(0.4, 0.5, 0.75)) + sheet(panesD, col(1, 0.74, 0.4), ' opacity=".8"')

  // The nave, running back from the west front: a snowy roof, a wall of lit pointed windows, a
  // lower aisle with its own roof, and a pier with a pinnacle and a flying buttress to each bay.
  const END = 0.72
  const ridge = (xr) => 0.585 - 0.2 * (xr - 0.24)
  const eave = (xr) => 0.462 - 0.15 * (xr - 0.24)
  const lean = (xr) => 0.335 - 0.1 * (xr - 0.24)
  const aisle = (xr) => 0.272 - 0.08 * (xr - 0.24)
  const slab = (top, fill) => `<path d="M${f(XR(0.24))} ${f(Y(top(0.24)))}L${f(XR(END))} ${f(Y(top(END)))}V${f(Y(GROUND))}H${f(XR(0.24))}z" fill="${fill}"/>`
  let naveGlassD = ''
  let naveBarsD = ''
  let piersD = ''
  let strutsD = ''
  let capsD = ''
  for (let i = 0; 0.262 + (i + 1) * 0.064 <= END + 0.001; i++) {
    const mid = 0.262 + (i + 0.5) * 0.064
    naveGlassD += arch(XR, mid, 0.0115, lean(mid) + 0.022, eave(mid) - 0.052, 2)
    naveBarsD += `M${f(XR(mid))} ${f(Y(lean(mid) + 0.022))}V${f(Y(eave(mid) - 0.034))}`
    const at = 0.262 + i * 0.064
    const head = lean(at) + 0.045
    piersD += bit(XR, at - 0.0062, at + 0.0062, GROUND, head) + `M${f(XR(at - 0.0058))} ${f(Y(head))}L${f(XR(at))} ${f(Y(head + 0.052))}L${f(XR(at + 0.0058))} ${f(Y(head))}z`
    strutsD += `M${f(XR(at))} ${f(Y(head - 0.012))}L${f(XR(at + 0.028))} ${f(Y(eave(at + 0.028) - 0.03))}`
    capsD += bit(XR, at - 0.0075, at + 0.0075, head - 0.004, head + 0.0025)
  }
  const nave =
    slab(ridge, 'url(#gsRoof)') + slab(eave, col(0.06, 0.082, 0.15)) +
    `<path d="M${f(XR(0.24))} ${f(Y(eave(0.24)))}L${f(XR(END))} ${f(Y(eave(END)))}" stroke="${col(0.11, 0.15, 0.25)}" stroke-width="8"/>` +
    `<g style="animation:gs-waver ${onTick(2.3)}s steps(23,end) infinite alternate">${sheet(naveGlassD, col(0.96, 0.7, 0.36))}</g>` +
    `<path d="${naveBarsD}" stroke="${col(0.05, 0.05, 0.09)}" stroke-width="2.2"/>` +
    slab(lean, col(0.3, 0.39, 0.64)) + slab(aisle, col(0.045, 0.062, 0.115)) +
    `<path d="${strutsD}" stroke="${col(0.03, 0.042, 0.082)}" stroke-width="7.6" stroke-linecap="round"/><path d="${strutsD}" stroke="${SNOW}" stroke-width="2.2" transform="translate(0 -3.4)" stroke-linecap="round"/>` +
    sheet(piersD, col(0.038, 0.052, 0.1)) + sheet(capsD, SNOW)

  // The west front. `M` is a place measured out from its middle, on the side the moon lights
  // (1) or the other (-1); `T` the same from the middle of a tower.
  const M = (side) => (m) => XR(FRONT + side * m)
  const T = (side) => (t) => XR(FRONT + side * (TOWER + t))
  let front = ''
  // The middle bay, its gable, and the gable's snow.
  front += box(XR, FRONT - BAY, FRONT + BAY, GROUND - 0.012, GABLE, 'url(#gsBay)')
  front += `<path d="M${f(XR(FRONT + BAY + 0.004))} ${f(Y(GABLE))}L${f(XR(FRONT))} ${f(Y(PEAK))}L${f(XR(FRONT - BAY - 0.004))} ${f(Y(GABLE))}z" fill="${col(0.05, 0.07, 0.13)}"/>`
  front += `<path d="M${f(XR(FRONT + BAY + 0.004))} ${f(Y(GABLE))}L${f(XR(FRONT))} ${f(Y(PEAK))}" stroke="${SNOW}" stroke-width="6" fill="none"/><path d="M${f(XR(FRONT))} ${f(Y(PEAK))}L${f(XR(FRONT - BAY - 0.004))} ${f(Y(GABLE))}" stroke="${SHADE}" stroke-width="5" fill="none"/>`
  front += `<circle cx="${f(XR(FRONT))}" cy="${f(Y(0.586))}" r="10.5" fill="${col(0.035, 0.045, 0.085)}"/><circle cx="${f(XR(FRONT))}" cy="${f(Y(0.586))}" r="7.5" fill="${col(0.95, 0.6, 0.3)}"/>`
  front += box(XR, FRONT - 0.0016, FRONT + 0.0016, PEAK - 0.006, PEAK + 0.03, col(0.045, 0.062, 0.115)) + `<circle cx="${f(XR(FRONT))}" cy="${f(Y(PEAK + 0.013))}" r="4.8" fill="${col(0.045, 0.062, 0.115)}"/>`
  // The two towers: wall, corner buttresses, spire with crockets, pinnacles, finial, and bands.
  for (const side of [1, -1]) {
    const t = T(side)
    const lit = side > 0
    front += box(t, -HALF, HALF, GROUND - 0.012, EAVES, lit ? 'url(#gsLit)' : 'url(#gsDim)')
    front += sheet(bit(t, HALF - 0.002, HALF + 0.012, GROUND - 0.012, 0.3) + bit(t, HALF - 0.002, HALF + 0.008, 0.3, 0.51) + bit(t, HALF - 0.002, HALF + 0.004, 0.51, 0.728), lit ? col(0.13, 0.175, 0.29) : col(0.05, 0.068, 0.13))
    // The spire, with its lit face on the moon's side.
    let knobs = ''
    for (let k = 1; k < 8; k++) for (const e of [1, -1]) {
      const v = EAVES + (k / 8.4) * (TIP - EAVES)
      knobs += `<circle cx="${f(t(e * 0.0345 * (1 - (v - EAVES) / (TIP - EAVES))))}" cy="${f(Y(v))}" r="3.4"/>`
    }
    front += `<path d="M${f(t(-0.0345))} ${f(Y(EAVES))}L${f(t(0))} ${f(Y(TIP))}L${f(t(0.0345))} ${f(Y(EAVES))}z" fill="${col(0.034, 0.047, 0.096)}"/><g fill="${col(0.034, 0.047, 0.096)}">${knobs}</g>`
    front += `<path d="M${f(t(0))} ${f(Y(EAVES))}L${f(t(0))} ${f(Y(TIP))}L${f(XR(FRONT + side * TOWER + 0.0345))} ${f(Y(EAVES))}z" fill="${col(0.13, 0.175, 0.3)}"/>`
    front += `<path d="M${f(XR(FRONT + side * TOWER + 0.0335))} ${f(Y(EAVES + 0.004))}L${f(XR(FRONT + side * TOWER + 0.002))} ${f(Y(TIP - 0.012))}" stroke="${col(0.56, 0.66, 0.9)}" stroke-width="3.4" opacity=".75"/>`
    front += sheet(arch(t, 0, 0.0074, EAVES + 0.02, EAVES + 0.04, 2), col(0.03, 0.042, 0.085)) + sheet(arch(t, 0, 0.0052, EAVES + 0.022, EAVES + 0.04, 2), col(1, 0.72, 0.36))
    front += box(t, -0.0013, 0.0013, TIP - 0.004, TIP + 0.03, col(0.05, 0.068, 0.125)) + `<circle cx="${f(t(0))}" cy="${f(Y(TIP + 0.004))}" r="4.6" fill="${col(0.05, 0.068, 0.125)}"/>`
    for (const e of [1, -1]) front += `<path d="M${f(t(e * 0.0325 - 0.0072))} ${f(Y(EAVES - 0.012))}V${f(Y(EAVES + 0.01))}L${f(t(e * 0.0325))} ${f(Y(EAVES + 0.082))}L${f(t(e * 0.0325 + 0.0072))} ${f(Y(EAVES + 0.01))}V${f(Y(EAVES - 0.012))}z" fill="${lit ? col(0.11, 0.15, 0.25) : col(0.045, 0.062, 0.12)}"/>`
    front += sheet(bit(t, -HALF - 0.003, HALF + 0.008, 0.508, 0.515) + bit(t, -HALF - 0.004, HALF + 0.004, 0.728, EAVES), col(0.1, 0.136, 0.23))
    front += sheet(bit(t, -HALF - 0.003, HALF + 0.008, 0.515, 0.519) + bit(t, -HALF - 0.004, -0.0345, EAVES, EAVES + 0.004) + bit(t, 0.0345, HALF + 0.004, EAVES, EAVES + 0.004) + bit(t, HALF + 0.008, HALF + 0.012, 0.297, 0.3025) + bit(t, HALF + 0.004, HALF + 0.008, 0.507, 0.5125), SNOW)
  }
  front += box(XR, FRONT - TOWER - HALF - 0.012, FRONT + TOWER + HALF + 0.012, 0.292, 0.299, col(0.1, 0.136, 0.23)) + box(XR, FRONT - TOWER - HALF - 0.012, FRONT + TOWER + HALF + 0.012, 0.299, 0.303, SNOW)
  front += box(XR, FRONT - BAY, FRONT + BAY, GABLE - 0.006, GABLE, col(0.1, 0.136, 0.23))

  // The lit glass: lancets in the towers, the row of small arches, the lights over the doors.
  let framesD = ''
  let glassD = ''
  let leadD = ''
  let bellD = ''
  let slatD = ''
  let doorD = ''
  let eyes = ''
  for (const side of [1, -1]) {
    const t = T(side)
    for (const e of [1, -1]) {
      framesD += arch(t, e * 0.0165, 0.011, 0.3296, 0.44, 3) + arch(t, e * 0.0165, 0.0118, 0.5496, 0.666, 3)
      glassD += arch(t, e * 0.0165, 0.0086, 0.332, 0.44, 3)
      leadD += `M${f(t(e * 0.0165))} ${f(Y(0.332))}V${f(Y(0.459))}`
      for (let k = 1; k < 7; k++) leadD += `M${f(t(e * 0.0165 - 0.0086))} ${f(Y(0.332 + k * 0.0172))}h${f(0.0172 * H)}`
      bellD += arch(t, e * 0.0165, 0.0094, 0.552, 0.666, 3)
      for (let k = 0; k < 9; k++) slatD += bit(t, e * 0.0165 - 0.0088, e * 0.0165 + 0.0088, 0.552 + k * 0.0125, 0.552 + k * 0.0125 + 0.0042)
    }
    framesD += arch(t, 0, 0.0193, 0.1, 0.166, 2)
    doorD += arch(t, 0, 0.0165, 0.1, 0.166, 2)
    glassD += `M${f(t(-0.015))} ${f(Y(0.169))}Q${f(t(0))} ${f(Y(0.2))} ${f(t(0.015))} ${f(Y(0.169))}z`
    for (const k of [-2, -1, 0, 1, 2]) leadD += `M${f(t(k * 0.0055))} ${f(Y(0.169))}v-22`
    eyes += `<circle cx="${f(t(0))}" cy="${f(Y(0.247))}" r="10.5" fill="${col(0.105, 0.14, 0.235)}"/><circle cx="${f(t(0))}" cy="${f(Y(0.247))}" r="7.8" fill="${col(1, 0.7, 0.34)}"/><path d="M${f(t(0) - 8)} ${f(Y(0.247))}h16M${f(t(0))} ${f(Y(0.247) - 8)}v16" stroke="${col(0.105, 0.14, 0.235)}" stroke-width="1.8"/>`
  }
  for (let k = -2; k <= 2; k++) glassD += arch(XR, FRONT + k * 0.0152, 0.0052, 0.314, 0.35, 2)
  // The great door: a deep arch, glass over the doors, and the doors a hand's width open.
  framesD += arch(XR, FRONT, 0.034, 0.1, 0.2, 2)
  const porch =
    sheet(arch(XR, FRONT, 0.031, 0.1, 0.2, 2), col(0.04, 0.05, 0.09)) +
    `<path d="${arch(XR, FRONT, 0.028, 0.1, 0.2, 2)}${arch(XR, FRONT, 0.0248, 0.1, 0.2, 2)}" fill="none" stroke="${col(0.1, 0.13, 0.215)}" stroke-width="1.6"/>` +
    sheet(arch(XR, FRONT, 0.021, 0.1, 0.2, 2), col(0.05, 0.034, 0.034)) +
    `<clipPath id="gsDoor"><path d="${arch(XR, FRONT, 0.021, 0.2, 0.2, 2)}"/></clipPath><g clip-path="url(#gsDoor)" style="animation:gs-waver ${onTick(1.9)}s steps(19,end) infinite alternate"><rect x="${f(XR(FRONT + 0.021))}" y="${f(Y(0.24))}" width="${f(0.042 * H)}" height="${f(0.04 * H)}" fill="${col(1, 0.74, 0.38)}"/><path d="${[-3, -2, -1, 0, 1, 2, 3].map((k) => `M${f(XR(FRONT + k * 0.0058))} ${f(Y(0.2))}v-40`).join('')}" stroke="${col(0.05, 0.034, 0.034)}" stroke-width="2"/></g>` +
    `<path d="M${f(XR(FRONT + 0.021))} ${f(Y(0.2))}h${f(0.042 * H)}M${f(XR(FRONT + 0.021))} ${f(Y(0.165))}h${f(0.042 * H)}M${f(XR(FRONT + 0.021))} ${f(Y(0.135))}h${f(0.042 * H)}" stroke="${col(0.02, 0.016, 0.022)}" stroke-width="3"/>` +
    `<rect x="${f(XR(FRONT) - 9)}" y="${f(Y(0.198))}" width="18" height="${f(0.098 * H)}" fill="url(#gsSeam)"/>` +
    box(XR, FRONT - 0.0017, FRONT + 0.0017, 0.1, 0.198, col(1, 0.84, 0.52))
  const windows =
    sheet(framesD, col(0.11, 0.145, 0.24)) + sheet(bellD, col(0.014, 0.02, 0.04)) + sheet(slatD, col(0.05, 0.068, 0.125)) + sheet(doorD, col(0.034, 0.026, 0.032)) +
    `<g style="animation:gs-waver ${onTick(2.7)}s steps(27,end) infinite alternate">${sheet(glassD, 'url(#gsGlass)')}</g>` +
    `<path d="${leadD}" stroke="${col(0.06, 0.05, 0.07)}" stroke-width="2"/>` + eyes

  // The rose window: violet and blue glass between twelve spokes, a gold or crimson roundel in
  // each, amber petals round a crimson heart, and the stone that holds them.
  const RX = XR(FRONT)
  const RY = Y(ROSE_Y)
  const R = ROSE_R * H
  const polar = (r, a) => `${f(RX + r * R * Math.cos(a))} ${f(RY + r * R * Math.sin(a))}`
  let wedges = ''
  let rounds = ''
  let spokes = ''
  for (let i = 0; i < 12; i++) {
    const a0 = (i * Math.PI) / 6
    const a1 = ((i + 1) * Math.PI) / 6
    wedges += `<path d="M${polar(0.44, a0)}L${polar(1.04, a0)}A${f(1.04 * R)} ${f(1.04 * R)} 0 0 1 ${polar(1.04, a1)}L${polar(0.44, a1)}z" fill="${[col(0.46, 0.2, 0.86), col(0.2, 0.32, 0.9), col(0.62, 0.16, 0.62)][i % 3]}"/>`
    wedges += `<path d="M${polar(0.17, a0)}L${polar(0.44, a0)}A${f(0.44 * R)} ${f(0.44 * R)} 0 0 1 ${polar(0.44, a1)}L${polar(0.17, a1)}z" fill="${i % 2 ? col(1, 0.82, 0.42) : col(1, 0.66, 0.24)}"/>`
    rounds += `<circle cx="${f(RX + 0.74 * R * Math.cos(a0 + Math.PI / 12))}" cy="${f(RY + 0.74 * R * Math.sin(a0 + Math.PI / 12))}" r="${f(0.185 * R)}" fill="${i % 2 ? col(0.92, 0.13, 0.2) : col(1, 0.76, 0.3)}"/>`
    spokes += `M${polar(0.18, a0)}L${polar(1.04, a0)}`
  }
  const rose =
    `<circle cx="${f(RX)}" cy="${f(RY)}" r="${f(2.1 * R)}" fill="url(#gsRose)"/><circle cx="${f(RX)}" cy="${f(RY)}" r="${f(1.2 * R)}" fill="${col(0.11, 0.145, 0.24)}"/>` +
    `<g style="animation:gs-waver ${onTick(3.1)}s steps(31,end) infinite alternate">${wedges}${rounds}<circle cx="${f(RX)}" cy="${f(RY)}" r="${f(0.17 * R)}" fill="${col(0.92, 0.12, 0.2)}"/></g>` +
    `<g fill="none" stroke="${col(0.05, 0.05, 0.085)}"><path d="${spokes}" stroke-width="${f(0.055 * R)}"/><circle cx="${f(RX)}" cy="${f(RY)}" r="${f(0.45 * R)}" stroke-width="${f(0.055 * R)}"/><circle cx="${f(RX)}" cy="${f(RY)}" r="${f(0.2 * R)}" stroke-width="${f(0.055 * R)}"/><circle cx="${f(RX)}" cy="${f(RY)}" r="${f(1.04 * R)}" stroke-width="${f(0.05 * R)}"/></g>`

  // The steps, the snow on them, and the light that falls out of the door.
  const steps =
    box(XR, FRONT - TOWER - HALF - 0.016, FRONT + TOWER + HALF + 0.016, GROUND - 0.012, 0.1, 'url(#gsBay)') +
    sheet(bit(XR, FRONT + 0.022, FRONT + TOWER + HALF + 0.016, 0.0965, 0.1015) + bit(XR, FRONT - TOWER - HALF - 0.016, FRONT - 0.022, 0.0965, 0.1015), SNOW) +
    `<ellipse cx="${f(XR(FRONT))}" cy="${f(Y(0.09))}" rx="${f(0.085 * H)}" ry="${f(0.05 * H)}" fill="url(#gsWarm)"/>`

  // The snow on the ground, with the lamp's light on it.
  let snowLine = `M0 ${H}`
  for (let x = 0; x <= WIDE + 0.02; x += 0.02) {
    const xr = WIDE - x
    snowLine += `L${f(XA(x))} ${f(Y(GROUND + 0.006 * Math.sin(x * 4.3 + 0.7) + 0.003 * Math.sin(x * 13.1) - 0.014 * Math.exp(-((xr - FRONT) * (xr - FRONT)) / 0.02)))}`
  }
  const ground =
    `<path d="${snowLine}L${W} ${H}z" fill="url(#gsSnow)"/>` +
    `<ellipse cx="${f(XL(LAMP_X))}" cy="${f(Y(GROUND - 0.012))}" rx="${f(0.2 * H)}" ry="${f(0.05 * H)}" fill="url(#gsWarm)"/>` +
    `<ellipse cx="${f(XR(FRONT))}" cy="${f(Y(0.066))}" rx="${f(0.12 * H)}" ry="${f(0.04 * H)}" fill="url(#gsWarm)" opacity=".7"/>`

  // The bare tree, the snow along its level limbs and round its foot, and the three ravens.
  let barkD = ''
  let lightD = ''
  let capD = ''
  for (const [ax, ay, bx, by, ra, rb, flat] of pieces()) {
    barkD += taper(XL(ax), Y(ay), ra * H, XL(bx), Y(by), rb * H)
    if (ra > 0.008) lightD += taper(XL(ax) - ra * H * 0.55, Y(ay), ra * H * 0.3, XL(bx) - rb * H * 0.55, Y(by), rb * H * 0.3)
    if (flat > 0.62) capD += taper(XL(ax), Y(ay) - ra * H * 0.72, ra * H * 0.42 + 0.5, XL(bx), Y(by) - rb * H * 0.72, rb * H * 0.42 + 0.5)
  }
  const bird = ([x, y, facing], i) => {
    // The shader's sitting raven, as tapered limbs.
    const P = (px, py) => [XL(x + facing * px), Y(y + py)]
    const part = (ax, ay, ra, bx, by, rb) => taper(...P(ax, ay), ra * H, ...P(bx, by), rb * H)
    const d =
      part(-0.0115, 0.0125, 0.0068, 0.004, 0.0255, 0.0108) + part(0.004, 0.0275, 0.0092, 0.0105, 0.039, 0.0076) + part(-0.0105, 0.0135, 0.0056, -0.028, -0.0005, 0.003) +
      part(0.0145, 0.0402, 0.0036, 0.026, 0.036, 0.0008) + part(-0.0005, 0, 0.0013, 0.0005, 0.012, 0.002) + part(0.0045, 0, 0.0013, 0.004, 0.012, 0.002)
    return `<path d="${d}" style="transform-origin:${f(XL(x))}px ${f(Y(y))}px;animation:gs-nod ${6 + 2 * i}s steps(1,end) -${onTick(i * 2.3)}s infinite"/>`
  }
  const tree =
    sheet(barkD, col(0.016, 0.022, 0.046)) + sheet(lightD, col(0.085, 0.115, 0.2), ' opacity=".8"') + sheet(capD, col(0.7, 0.8, 0.98)) +
    `<ellipse cx="${f(XL(0.071))}" cy="${f(Y(0.072))}" rx="${f(0.065 * H)}" ry="${f(0.0245 * H)}" fill="url(#gsSnow)"/>` +
    `<g fill="${col(0.012, 0.016, 0.034)}">${PERCHES.map(bird).join('')}</g>`

  // The iron fence, with snow on its top rail, and the stone pier where it meets the steps.
  const fenceEnd = WIDE - 0.29
  let barsD = ''
  let tipsD = ''
  for (let i = 0; (i + 0.5) * 0.0125 < fenceEnd; i++) {
    const x = XA((i + 0.5) * 0.0125)
    barsD += `M${f(x)} ${f(Y(GROUND - 0.02))}V${f(Y(0.168))}`
    tipsD += `M${f(x - 3.2)} ${f(Y(0.171))}L${f(x)} ${f(Y(0.182))}L${f(x + 3.2)} ${f(Y(0.171))}L${f(x)} ${f(Y(0.164))}z`
  }
  let postsD = ''
  let balls = ''
  let ballCaps = ''
  for (let i = -1; (i + 0.19) * 0.15 < fenceEnd; i++) {
    const x = (i + 0.19) * 0.15
    if (x < 0) continue
    postsD += bit(XA, x - 0.0036, x + 0.0036, GROUND - 0.02, 0.188)
    balls += `<circle cx="${f(XA(x))}" cy="${f(Y(0.193))}" r="6.2"/>`
    ballCaps += `M${f(XA(x) - 5.6)} ${f(Y(0.1955))}A6.2 6.2 0 0 1 ${f(XA(x) + 5.6)} ${f(Y(0.1955))}z`
  }
  const fence =
    `<path d="${barsD}" stroke="${IRON}" stroke-width="2.2"/>` + sheet(tipsD + postsD + bit(XA, 0, fenceEnd, 0.103, 0.108) + bit(XA, 0, fenceEnd, 0.151, 0.156), IRON) + `<g fill="${IRON}">${balls}</g>` +
    sheet(bit(XA, 0, fenceEnd, 0.156, 0.1588) + ballCaps, SNOW) +
    box(XR, 0.264, 0.29, GROUND - 0.02, 0.2, col(0.07, 0.096, 0.17)) + box(XR, 0.261, 0.293, 0.2, 0.2065, SNOW)

  // The lamp: a post on a foot, a crossbar, and a lantern with its flame, a cap, and snow on it.
  const L = (x) => XL(LAMP_X + x)
  const lamp =
    `<circle cx="${f(L(0))}" cy="${f(Y(LAMP_Y))}" r="${f(0.3 * H)}" fill="url(#gsLamp)" style="animation:gs-waver ${onTick(1.7)}s steps(17,end) infinite alternate"/>` +
    sheet(bit(L, -0.0034, 0.0034, GROUND - 0.02, 0.33) + bit(L, -0.009, 0.009, GROUND - 0.02, 0.112) + bit(L, -0.0062, 0.0062, 0.112, 0.138) + bit(L, -0.0056, 0.0056, 0.2, 0.207) + bit(L, -0.015, 0.015, 0.303, 0.3075) + bit(L, -0.0105, 0.0105, 0.325, 0.33), IRON) +
    `<path d="M${f(L(-0.0092))} ${f(Y(0.33))}L${f(L(-0.0153))} ${f(Y(0.377))}H${f(L(0.0153))}L${f(L(0.0092))} ${f(Y(0.33))}z" fill="${col(1, 0.8, 0.46)}" stroke="${IRON}" stroke-width="2.4"/>` +
    `<ellipse cx="${f(L(0))}" cy="${f(Y(LAMP_Y))}" rx="5" ry="8" fill="${col(1, 0.96, 0.8)}"/><path d="M${f(L(0))} ${f(Y(0.33))}V${f(Y(0.377))}" stroke="${IRON}" stroke-width="1.8"/>` +
    `<path d="M${f(L(-0.019))} ${f(Y(0.377))}H${f(L(0.019))}V${f(Y(0.383))}H${f(L(0.015))}L${f(L(0))} ${f(Y(0.404))}L${f(L(-0.015))} ${f(Y(0.383))}H${f(L(-0.019))}z" fill="${IRON}"/>` + box(L, -0.0012, 0.0012, 0.4, 0.416, IRON) +
    `<path d="M${f(L(-0.012))} ${f(Y(0.3875))}L${f(L(-0.002))} ${f(Y(0.4035))}L${f(L(0.008))} ${f(Y(0.3875))}z" fill="${SNOW}"/>`

  // Snow coming down, in three sheets that fall at different speeds.
  const flakes = (count, small, big) => {
    let out = ''
    for (let i = 0; i < count; i++) out += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H)}" r="${f(small + rnd() * (big - small))}"/>`
    return out
  }
  const fall = (sheetOf, seconds, opacity) => `<g fill-opacity="${opacity}" style="animation:gs-fall ${onTick(seconds)}s steps(${Math.round(onTick(seconds) * 10)},end) infinite"><g>${sheetOf}</g><g transform="translate(0 ${H})">${sheetOf}</g></g>`
  const snow = `<g fill="${col(0.9, 0.94, 1)}">${fall(flakes(110, 1.1, 1.9), 34, 0.5)}${fall(flakes(70, 2, 3.2), 21, 0.72)}${fall(flakes(26, 4.5, 8), 12, 0.42)}</g>`

  return svgDoc({
    defs:
      `<linearGradient id="gsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.024, 0.05, 0.14)}"/><stop offset=".6" stop-color="${col(0.06, 0.11, 0.25)}"/><stop offset="1" stop-color="${col(0.12, 0.2, 0.42)}"/></linearGradient>` +
      `<radialGradient id="gsAir"><stop offset="0" stop-color="${col(0.5, 0.68, 0.98)}" stop-opacity=".62"/><stop offset=".35" stop-color="${col(0.5, 0.68, 0.98)}" stop-opacity=".3"/><stop offset="1" stop-color="${col(0.5, 0.68, 0.98)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="gsMoon"><stop offset="0" stop-color="${col(0.92, 0.95, 1)}"/><stop offset="1" stop-color="${col(0.72, 0.77, 0.86)}"/></radialGradient>` +
      `<linearGradient id="gsRoof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.4, 0.5, 0.78)}"/><stop offset="1" stop-color="${col(0.34, 0.43, 0.67)}"/></linearGradient>` +
      `<linearGradient id="gsLit" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${col(0.04, 0.056, 0.11)}"/><stop offset="1" stop-color="${col(0.115, 0.155, 0.265)}"/></linearGradient>` +
      `<linearGradient id="gsDim" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${col(0.036, 0.05, 0.1)}"/><stop offset="1" stop-color="${col(0.1, 0.136, 0.235)}"/></linearGradient>` +
      `<linearGradient id="gsBay" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${col(0.034, 0.047, 0.094)}"/><stop offset="1" stop-color="${col(0.088, 0.12, 0.205)}"/></linearGradient>` +
      `<linearGradient id="gsGlass" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${col(1, 0.8, 0.46)}"/><stop offset="1" stop-color="${col(0.92, 0.6, 0.28)}"/></linearGradient>` +
      `<linearGradient id="gsSnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.5, 0.6, 0.86)}"/><stop offset=".4" stop-color="${col(0.3, 0.38, 0.62)}"/><stop offset="1" stop-color="${col(0.17, 0.24, 0.42)}"/></linearGradient>` +
      `<radialGradient id="gsWarm"><stop offset="0" stop-color="${col(1, 0.66, 0.3)}" stop-opacity=".5"/><stop offset="1" stop-color="${col(1, 0.66, 0.3)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="gsLamp"><stop offset="0" stop-color="${col(1, 0.68, 0.32)}" stop-opacity=".6"/><stop offset=".25" stop-color="${col(1, 0.68, 0.32)}" stop-opacity=".24"/><stop offset="1" stop-color="${col(1, 0.68, 0.32)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="gsRose"><stop offset=".45" stop-color="${col(0.85, 0.3, 0.5)}" stop-opacity=".4"/><stop offset="1" stop-color="${col(0.85, 0.3, 0.5)}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="gsSeam"><stop offset="0" stop-color="${col(1, 0.66, 0.26)}" stop-opacity="0"/><stop offset=".5" stop-color="${col(1, 0.66, 0.26)}" stop-opacity=".45"/><stop offset="1" stop-color="${col(1, 0.66, 0.26)}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="gsCalm"><stop offset=".14" stop-color="#03050c" stop-opacity=".5"/><stop offset=".2" stop-color="#03050c" stop-opacity="0"/><stop offset=".26" stop-color="#03050c" stop-opacity="0"/><stop offset=".41" stop-color="#03050c" stop-opacity=".72"/><stop offset=".8" stop-color="#03050c" stop-opacity=".72"/><stop offset=".875" stop-color="#03050c" stop-opacity="0"/></linearGradient>`,
    css:
      '@keyframes gs-waver{0%{opacity:1}100%{opacity:.84}}' +
      `@keyframes gs-fall{0%{transform:translateY(-${H}px)}100%{transform:translateY(0)}}` +
      '@keyframes gs-drift{0%{transform:translateX(-70px)}100%{transform:translateX(70px)}}' +
      '@keyframes gs-nod{0%{transform:rotate(0deg)}80%{transform:rotate(-7deg)}90%{transform:rotate(0deg)}100%{transform:rotate(0deg)}}',
    body:
      `<rect width="${W}" height="${H}" fill="url(#gsSky)"/><g fill="${col(0.8, 0.86, 1)}">${stars}</g>${moon}` +
      `<g style="animation:gs-drift ${onTick(90)}s steps(900,end) infinite alternate">${clouds}</g>` +
      town + nave + front + windows + rose + porch + steps + ground + tree + fence + lamp + snow +
      `<rect width="${W}" height="${H}" fill="url(#gsCalm)"/>`,
  })
}
