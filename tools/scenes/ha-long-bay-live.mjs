// Ha Long Bay Live's picture for wherever its shader (tools/shaders/ha-long-bay-live.ts) does
// not play: the same bay from the same measures, as flat shapes. Limestone islands in layers
// that fade into mist, the junk with her three ribbed red sails and her lanterns, the tall
// island with the floating village at its foot, the rower in the basket boat, and two lotus
// lanterns afloat. Mist drifts, the lamps waver, the boats ride the swell, the lanterns drift,
// and light glints on the water, all in steps on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

// As in the shader.
const HORIZON = 0.4
const LEFT_Y = 0.318
const RIGHT_Y = 0.31
const VILLAGE_Y = 0.292
const JUNK_Y = 0.258
const BOAT_Y = 0.152
const JUNK_X = 0.126
const HALF = 0.098
const BOAT_X = 0.152
const GLOW_X = 0.24
const WIDE = W / H
// Across the whole window, from the sidebar's edge, and from the right edge: all in window heights.
const XA = (x) => x * H
const XL = (x) => 0.165 * W + x * H
const XR = (x) => W - x * H
const Y = (v) => H - v * H
const col = (r, g, b) => '#' + [r, g, b].map((c) => Math.round(255 * Math.min(1, Math.max(0, c))).toString(16).padStart(2, '0')).join('')
const mix = (a, b, t) => a + (b - a) * t
const mix3 = (a, b, t) => a.map((c, i) => mix(c, b[i], t))
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const fract = (v) => v - Math.floor(v)
const hash = (x, y) => fract(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453)
const pts = (list) => 'M' + list.map((q) => `${f(q[0])} ${f(q[1])}`).join('L') + 'z'
// The haze distance lends a thing: peach low down, blue-gray higher up.
const haze = (v) => mix3([0.8, 0.55, 0.52], [0.36, 0.39, 0.52], smooth(HORIZON, HORIZON + 0.3, v))
const AMBER = col(1, 0.7, 0.32)
const WOOD = col(0.15, 0.085, 0.055)
const SPAR = col(0.085, 0.05, 0.04)

export default function scene() {
  const rnd = rng(0x4a10)
  const glowAt = 0.165 * WIDE + GLOW_X

  // The first stars.
  let stars = ''
  let winks = ''
  for (let i = 0; i < 46; i++) {
    const star = `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H * 0.3)}" r="${f(0.8 + rnd() * 0.9)}" opacity="${f(0.35 + 0.55 * rnd())}"/>`
    const beat = onTick(3 + rnd() * 4)
    if (i % 5 === 0) winks += `<g style="animation:hl-wink ${beat}s steps(${Math.round(beat * 10)},end) infinite alternate">${star}</g>`
    else stars += star
  }
  // A few thin streaks of cloud, lit from below.
  let clouds = ''
  for (let i = 0; i < 6; i++) clouds += `<ellipse cx="${f(rnd() * W)}" cy="${f(Y(0.47 + rnd() * 0.2))}" rx="${f(70 + rnd() * 120)}" ry="${f(3 + rnd() * 5)}" opacity="${f(0.1 + 0.12 * rnd())}"/>`

  // The top of an island over its waterline, at a spot across the window: the shader's own sum.
  const crest = (xa, cx, half, tall, seed, far) => {
    const t = (xa - cx) / half
    const side = Math.abs(t)
    if (side >= 1) return 0
    const cube = side * side * side
    const lump = 0.8 + 0.15 * Math.abs(Math.sin(t * 2.3 + seed * 9.1)) + 0.07 * Math.abs(Math.sin(t * 5.9 + seed * 4.3))
    const trees = 0.004 * (1 - far) * Math.abs(Math.sin(xa * 120 + seed * 30)) * (0.5 + 0.5 * Math.sin(xa * 41 + seed * 11))
    return tall * Math.sqrt(Math.max(1 - cube * cube, 0)) * lump + trees
  }
  // An island and its mirror image in the water: gray cliffs that catch the last light on the
  // side toward where the sun went down, and a wooded top.
  let grads = ''
  const isle = (base, cx, half, tall, seed, far, n) => {
    const outline = []
    const wooded = []
    const under = []
    const STEPS = Math.max(24, Math.round(half * 420))
    for (let i = 0; i <= STEPS; i++) {
      const t = -0.995 + (1.99 * i) / STEPS
      const xa = cx + t * half
      const top = crest(xa, cx, half, tall, seed, far)
      outline.push([XA(xa), Y(base + top)])
      under.push([XA(xa), Y(base - top / 1.07)])
      const edge = 0.58 - 0.2 * Math.sin(xa * 47 + seed * 3) - 0.17 * Math.sin(xa * 19 + seed)
      wooded.push([XA(xa), Y(base + top * clamp(edge, 0.3, 0.92))])
    }
    const foot = [[XA(cx + 0.95 * half), Y(base)], [XA(cx - 0.95 * half), Y(base)]]
    const mid = base + tall * 0.4
    const away = Math.pow(far, 0.9)
    const lit = mix3([0.17 + 0.07, 0.165 + 0.04, 0.195 + 0.02], haze(mid), away)
    const dim = mix3([0.15, 0.148, 0.18], haze(mid), away)
    const trees = col(...mix3([0.04, 0.105, 0.08], haze(base + tall * 0.8), away))
    const toward = glowAt > cx ? 1 : 0
    grads += `<linearGradient id="hlI${n}" x1="${toward ? 1 : 0}" y1="0" x2="${toward ? 0 : 1}" y2="0"><stop offset="0" stop-color="${col(...lit)}"/><stop offset=".55" stop-color="${col(...dim)}"/></linearGradient>`
    const mirror = col(...mix3(mix3(dim, [0.02, 0.1, 0.1], 0.45), [0.3, 0.28, 0.3], far * 0.5))
    return (
      `<path d="${pts([...under, ...foot])}" fill="${mirror}" opacity="${f(0.62 - 0.25 * far)}"/>` +
      `<path d="${pts([...outline, ...foot])}" fill="url(#hlI${n})"/>` +
      `<path d="${pts([...outline, ...wooded.slice().reverse()])}" fill="${trees}"/>`
    )
  }
  // A row of far islands, set out by chance as the shader sets them, as one shape in the haze.
  const row = (base, plot, tallest, seed, far) => {
    const top = []
    const under = []
    for (let px = -10; px <= W + 10; px += 8) {
      const xa = px / H
      const here = Math.floor(xa / plot)
      let up = 0
      for (let k = 0; k < 3; k++) {
        const n = here + k - 1
        const t = (xa - (n + 0.5 + 0.5 * (hash(n, seed) - 0.5)) * plot) / (plot * (0.3 + 0.4 * hash(n, seed + 1.7)))
        const cube = Math.abs(t * t * t)
        const tall = hash(n, seed + 5.3) > 0.3 ? tallest * (0.35 + 0.65 * hash(n, seed + 3.1)) : 0
        up = Math.max(up, tall * Math.sqrt(Math.max(1 - cube * cube, 0)) * (0.8 + 0.15 * Math.abs(Math.sin(t * 2.3 + n * 2.7)) + 0.07 * Math.abs(Math.sin(t * 5.9 + n * 1.3))))
      }
      top.push([px, Y(base + up)])
      under.push([px, Y(base - up / 1.07)])
    }
    const ends = [[W + 10, Y(base)], [-10, Y(base)]]
    const shade = mix3([0.29, 0.25, 0.29], haze(base + tallest * 0.4), far)
    return `<path d="${pts([...under, ...ends])}" fill="${col(...mix3(shade, [0.25, 0.3, 0.3], 0.3))}" opacity=".4"/><path d="${pts([...top, ...ends])}" fill="${col(...shade)}"/>`
  }
  const farRows = row(HORIZON + 0.003, 0.21, 0.085, 3.1, 0.86) + row(HORIZON - 0.004, 0.33, 0.15, 7.7, 0.6)
  const midIsles =
    isle(0.374, 0.165 * WIDE + 0.4, 0.085, 0.2, 1.3, 0.36, 1) + isle(0.381, 0.5 * WIDE, 0.1, 0.13, 2.9, 0.44, 2) +
    isle(0.376, 0.66 * WIDE, 0.07, 0.22, 4.2, 0.38, 3) + isle(0.37, WIDE - 0.4, 0.085, 0.17, 5.8, 0.33, 4)
  const nearIsles =
    isle(LEFT_Y, 0.165 * WIDE - 0.16, 0.1, 0.3, 6.6, 0.07, 5) + isle(LEFT_Y, 0.165 * WIDE - 0.055, 0.1, 0.44, 8.4, 0.05, 6) +
    isle(RIGHT_Y + 0.003, WIDE - 0.285, 0.07, 0.2, 9.3, 0.09, 7) + isle(RIGHT_Y, WIDE + 0.04, 0.11, 0.36, 11.9, 0.05, 8) + isle(RIGHT_Y, WIDE - 0.1, 0.15, 0.47, 10.7, 0.04, 9)

  // Mist: long soft banks along the far water and between the islands, drifting.
  const bank = (v, count, tall, opacity) => {
    let out = ''
    for (let i = 0; i < count; i++) out += `<ellipse cx="${f((i + 0.2 + 0.6 * rnd()) * (W + 600) / count - 300)}" cy="${f(Y(v + (rnd() - 0.5) * 0.012))}" rx="${f(190 + rnd() * 170)}" ry="${f(tall * (0.7 + 0.6 * rnd()))}" fill="url(#hlMist)" opacity="${f(opacity * (0.6 + 0.4 * rnd()))}"/>`
    return out
  }
  const mistFar = `<g style="animation:hl-drift ${onTick(120)}s steps(1200,end) infinite alternate">${bank(HORIZON + 0.012, 7, 26, 0.75)}</g>`
  const mistLow = `<g style="animation:hl-drift ${onTick(90)}s steps(900,end) infinite alternate-reverse">${bank(0.352, 5, 20, 0.5)}${bank(HORIZON + 0.075, 4, 30, 0.34)}</g>`

  // A lamp: its halo, the lamp itself, and the long light it lays on the water under it.
  const lamp = (x, y, r, waterline, n) =>
    `<g style="animation:hl-waver ${onTick(1.3 + 0.4 * (n % 4))}s steps(${Math.round(onTick(1.3 + 0.4 * (n % 4)) * 10)},end) infinite alternate">` +
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 5.5)}" fill="url(#hlLamp)"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${AMBER}"/>` +
    `<ellipse cx="${f(x)}" cy="${f(waterline + (waterline - y) * 0.55 + 22)}" rx="${f(r * 1.7)}" ry="${f(30 + r * 4)}" fill="url(#hlStreak)"/></g>`

  // The floating village: four houses on rafts with pitched roofs and lit doorways, and two
  // moored boats.
  const V = (hx, vy, at) => [XR(at + hx), Y(VILLAGE_Y + vy)]
  let village = ''
  let villageLamps = ''
  const house = (at, half, tall, roof, n) => {
    const box = (x0, x1, y0, y1, fill) => `<path d="${pts([V(x0, y0, at), V(x1, y0, at), V(x1, y1, at), V(x0, y1, at)])}" fill="${fill}"/>`
    village +=
      `<path d="${pts([V(-half, -0.004, at), V(half, -0.004, at), V(half, -tall / 1.07, at), V(-half, -tall / 1.07, at)])}" fill="${col(0.05, 0.07, 0.08)}" opacity=".45"/>` +
      box(-half - 0.01, half + 0.01, -0.002, 0.004, col(0.1, 0.075, 0.06)) + box(-half, half, 0.004, tall, col(0.17, 0.14, 0.13)) +
      `<path d="${pts([V(-half - 0.007, tall, at), V(0, tall + 0.017, at), V(half + 0.007, tall, at)])}" fill="${roof}"/>` +
      box(-0.0036, 0.0036, 0.004, 0.0145, col(1, 0.78, 0.42)) + box(half * 0.5, half * 0.5 + 0.004, 0.009, 0.014, col(1, 0.82, 0.5))
    villageLamps += lamp(XR(at), Y(VILLAGE_Y + 0.009), 3.2, Y(VILLAGE_Y), n)
  }
  house(0.046, 0.014, 0.021, col(0.1, 0.27, 0.29), 0)
  house(0.093, 0.017, 0.025, col(0.4, 0.19, 0.12), 1)
  house(0.142, 0.013, 0.019, col(0.13, 0.21, 0.36), 2)
  house(0.189, 0.016, 0.023, col(0.16, 0.25, 0.25), 3)
  for (const at of [0.232, 0.118]) {
    const hull = []
    for (let i = 0; i <= 12; i++) { const hx = -0.021 + (0.042 * i) / 12; hull.push(V(hx, 0.007 + 0.006 * smooth(0.012, 0.021, Math.abs(hx)), at)) }
    village += `<path d="${pts([...hull, V(0.021, 0, at), V(-0.021, 0, at)])}" fill="${col(0.09, 0.06, 0.055)}"/>`
  }

  // The junk. J turns the shader's own measures (across from her middle, up from her waterline)
  // into points; M does the same for her mirror image.
  const J = (jx, jy) => [XL(JUNK_X + jx), Y(JUNK_Y + jy)]
  const M = (jx, jy) => [XL(JUNK_X + jx), Y(JUNK_Y - jy / 1.07)]
  const sheer = (s) => 0.028 + 0.046 * smooth(0.3, 0.95, -s) + 0.026 * smooth(0.3, 1.06, s) ** 2
  const keel = (s) => 0.054 * smooth(0.6, 1.07, s) ** 2 + 0.03 * smooth(0.84, 1, -s)
  const hullLine = (to, lift = 0) => {
    const top = []
    const low = []
    for (let i = 0; i <= 40; i++) {
      const s = -1.04 + (2.11 * i) / 40
      top.push(to(s * HALF, sheer(s) - lift))
      if (s >= -0.93) low.push(to(s * HALF, Math.min(keel(s), sheer(s))))
    }
    return { top, low }
  }
  const hull = hullLine(J)
  const strake = hullLine(J, 0.0095)
  const rail = hullLine(J, 0.0025)
  const wetHull = hullLine(M)
  // A sail on its mast, as the shader cuts it: its outline, and its ribs.
  const mastFore = (jy) => 0.06 + 0.07 * (jy - 0.03)
  const sail = (to, mastAt, foot, across, tall, ribs) => {
    const leech = (t) => across * (0.7 + 0.3 * Math.sin(Math.PI * clamp(t * 1.15, 0, 1))) * (1 - 0.55 * smooth(0.55, 1, t)) * (1 + 0.045 * Math.abs(Math.sin(Math.PI * t * ribs)))
    const luff = (t) => across * (0.19 - 0.1 * t)
    // Where a spot on the cloth is: `px` aft of the mast, `t` of the way up.
    const spot = (px, t) => {
      const jy = foot + t * tall + 0.27 * px
      return to(mastAt(jy) - px, jy)
    }
    const aft = []
    const fore = []
    const N = ribs * 6
    for (let i = 0; i <= N; i++) { const t = i / N; aft.push(spot(leech(t), t)); fore.push(spot(-luff(t), t)) }
    let ribLines = ''
    for (let k = 0; k <= ribs; k++) { const t = Math.min(k / ribs, 0.985); const a = spot(-luff(t), t); const b = spot(leech(t), t); ribLines += `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}` }
    return { outline: pts([...fore, ...aft.reverse()]), ribLines }
  }
  const SAILS = [[() => -0.071, 0.088, 0.044, 0.1, 5], [() => 0.004, 0.078, 0.07, 0.212, 8], [mastFore, 0.05, 0.054, 0.15, 6]]
  const mast = (to, x0, x1, y0, y1, lean = () => 0) => `<path d="${pts([to(x0 + lean(y0), y0), to(x1 + lean(y0), y0), to(x1 + lean(y1), y1), to(x0 + lean(y1), y1)])}" fill="${SPAR}"/>`
  const lean = (jy) => 0.07 * (jy - 0.03)
  const MASTS = [[-0.0726, -0.0694, 0.06, 0.208], [0.002, 0.006, 0.05, 0.312], [0.0583, 0.0617, 0.03, 0.222, lean]]
  let rig = ''
  let wetRig = ''
  SAILS.forEach((cut, i) => {
    const up = sail(J, ...cut)
    const down = sail(M, ...cut)
    rig += mast(J, ...MASTS[i]) + `<path d="${up.outline}" fill="url(#hlSail)"/><path d="${up.ribLines}" stroke="${col(0.21, 0.035, 0.035)}" stroke-width="2.2" fill="none"/>`
    wetRig += `<path d="${down.outline}" fill="url(#hlWetSail)"/>`
  })
  const house0 = -0.56 * HALF
  const house1 = 0.2 * HALF
  let panes = ''
  for (let k = 0; (k + 0.2) * 0.0125 < house1 - house0 - 0.003; k++) {
    if (hash(k, 4.4) <= 0.22) continue
    const x0 = Math.max(house0 + 0.003, house0 + (k + 0.2) * 0.0125)
    const x1 = Math.min(house1 - 0.003, house0 + (k + 0.8) * 0.0125)
    if (x1 > x0) panes += pts([J(x0, 0.048), J(x1, 0.048), J(x1, 0.06), J(x0, 0.06)])
  }
  const jbox = (x0, x1, y0, y1, fill) => `<path d="${pts([J(x0, y0), J(x1, y0), J(x1, y1), J(x0, y1)])}" fill="${fill}"/>`
  let junkLamps = ''
  for (let k = 0; k < 4; k++) { const [x, y] = J(house0 - 0.004 + (k + 0.5) * 0.0215, 0.0605); junkLamps += lamp(x, y, 3.4, Y(JUNK_Y), k) }
  junkLamps += lamp(...J(-0.0995, 0.097), 4.2, Y(JUNK_Y), 5) + lamp(...J(0.094, 0.064), 3.6, Y(JUNK_Y), 6)
  const junk =
    `<path d="${pts([...wetHull.top, ...wetHull.low.slice().reverse()])}" fill="${col(0.07, 0.05, 0.05)}" opacity=".55"/>${wetRig}` +
    `<g style="animation:hl-ride ${onTick(4.5)}s steps(45,end) infinite alternate">` +
    rig +
    `<path d="${pts([...hull.top, ...hull.low.slice().reverse()])}" fill="${WOOD}"/>` +
    `<path d="${pts([...hull.top, ...strake.top.slice().reverse()])}" fill="${col(0.36, 0.2, 0.1)}"/>` +
    `<path d="${pts([...hull.top, ...rail.top.slice().reverse()])}" fill="${col(0.56, 0.36, 0.18)}"/>` +
    jbox(house0, house1, 0.03, 0.066, col(0.21, 0.115, 0.07)) + `<path d="${panes}" fill="${col(1, 0.8, 0.44)}"/>` +
    jbox(house0 - 0.006, house1 + 0.006, 0.066, 0.0705, col(0.1, 0.055, 0.04)) + jbox(house0 - 0.004, house1 + 0.004, 0.0705, 0.0725, col(0.34, 0.2, 0.1)) +
    jbox(-0.1005, -0.0985, 0.07, 0.094, SPAR) + junkLamps + '</g>'

  // The basket boat and its rower. B turns the shader's measures into points.
  const B = (bx, by) => [XR(BOAT_X + bx), Y(BOAT_Y + by)]
  const bowl = []
  for (let i = 0; i <= 20; i++) { const a = Math.PI * (1 + i / 20); bowl.push(B(0.037 * Math.cos(a), 0.017 + 0.021 * Math.sin(a))) }
  const wetBowl = bowl.map((q) => [q[0], 2 * Y(BOAT_Y) - q[1]])
  const bbox = (x0, x1, y0, y1, fill) => `<path d="${pts([B(x0, y0), B(x1, y0), B(x1, y1), B(x0, y1)])}" fill="${fill}"/>`
  const boat =
    `<path d="${pts(wetBowl)}" fill="${col(0.05, 0.06, 0.06)}" opacity=".5"/>` +
    `<g style="animation:hl-ride ${onTick(3.3)}s steps(33,end) infinite alternate-reverse">` +
    `<path d="M${B(0.002, 0.034).map(f).join(' ')}L${B(-0.034, 0.004).map(f).join(' ')}" stroke="${col(0.16, 0.1, 0.06)}" stroke-width="4.4" stroke-linecap="round"/>` +
    bbox(0.0015, 0.0125, 0.012, 0.04, col(0.1, 0.13, 0.22)) + `<circle cx="${f(B(0.007, 0)[0])}" cy="${f(Y(BOAT_Y + 0.0445))}" r="5.6" fill="${col(0.2, 0.14, 0.11)}"/>` +
    `<path d="${pts([B(0.007 - 0.0185, 0.0485), B(0.007, 0.0655), B(0.007 + 0.0185, 0.0485)])}" fill="url(#hlHat)"/>` +
    `<path d="${pts(bowl)}" fill="${col(0.3, 0.22, 0.14)}"/>` + bbox(-0.037, 0.037, 0.0158, 0.0182, col(0.5, 0.38, 0.22)) + '</g>'

  // A lotus lantern afloat: five paper petals round a candle, its glow, and its light on the water.
  const petal = (cx, half, tall, tilt, big) => {
    const left = []
    const right = []
    for (let i = 0; i <= 10; i++) {
      const t = i / 10
      const wide = half * Math.sqrt(t) * (1 - t * t) * 2.2
      left.push([(cx + tilt * t * t - wide) * big * H, -t * tall * big * H])
      right.push([(cx + tilt * t * t + wide) * big * H, -t * tall * big * H])
    }
    return pts([...left, ...right.reverse()])
  }
  const lotus = (x, v, drift, seconds, n) => {
    const big = mix(0.55, 1.35, clamp((HORIZON - v) / HORIZON, 0, 1))
    const side = petal(-0.011, 0.0062, 0.017, -0.009, big) + petal(0.011, 0.0062, 0.017, 0.009, big) + petal(-0.0055, 0.0066, 0.024, -0.0035, big) + petal(0.0055, 0.0066, 0.024, 0.0035, big)
    return (
      `<g style="animation:hl-float${n} ${onTick(seconds)}s steps(${Math.round(onTick(seconds) * 10)},end) infinite alternate"><g transform="translate(${f(x)} ${f(Y(v))})">` +
      `<g style="animation:hl-waver ${onTick(1.6 + 0.3 * n)}s steps(${Math.round(onTick(1.6 + 0.3 * n) * 10)},end) infinite alternate">` +
      `<circle r="${f(62 * big)}" fill="url(#hlLamp)"/><ellipse cy="${f(40 * big)}" rx="${f(7 * big)}" ry="${f(46 * big)}" fill="url(#hlStreak)"/></g>` +
      `<path d="${side}" fill="${col(0.92, 0.46, 0.55)}"/><path d="${petal(0, 0.0068, 0.028, 0, big)}" fill="url(#hlPetal)"/>` +
      `</g></g>`
    )
  }
  const lanterns = lotus(XL(0.08), 0.125, 60, 46, 1) + lotus(XR(0.075), 0.066, 46, 38, 2)

  // Light on the water: short dashes under the afterglow, in three lots that take turns.
  const dashes = (count) => {
    let out = ''
    for (let i = 0; i < count; i++) {
      const depth = Math.pow(rnd(), 0.8) * (HORIZON - 0.02)
      const spread = Math.sqrt(0.004 + depth * depth * 0.45) * 1.25
      const xa = glowAt + (rnd() + rnd() + rnd() - 1.5) * spread
      out += `<ellipse cx="${f(XA(xa))}" cy="${f(Y(HORIZON - 0.004 - depth))}" rx="${f(3 + depth * 34 * (0.5 + rnd()))}" ry="${f(0.7 + depth * 3)}"/>`
    }
    return out
  }
  const glints = [0, 1, 2].map((n) => `<g opacity=".3" style="animation:hl-glint ${onTick(2.4)}s steps(24,end) ${f(-0.8 * n)}s infinite">${dashes(46)}</g>`).join('')

  return svgDoc({
    defs:
      `<linearGradient id="hlSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.035, 0.1, 0.21)}"/><stop offset=".3" stop-color="${col(0.07, 0.19, 0.32)}"/><stop offset=".55" stop-color="${col(0.2, 0.32, 0.45)}"/><stop offset=".72" stop-color="${col(0.56, 0.4, 0.53)}"/><stop offset=".88" stop-color="${col(0.95, 0.56, 0.47)}"/><stop offset="1" stop-color="${col(1, 0.74, 0.5)}"/></linearGradient>` +
      `<linearGradient id="hlSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.72, 0.6, 0.42)}"/><stop offset=".1" stop-color="${col(0.5, 0.42, 0.38)}"/><stop offset=".3" stop-color="${col(0.2, 0.3, 0.36)}"/><stop offset=".6" stop-color="${col(0.06, 0.22, 0.27)}"/><stop offset="1" stop-color="${col(0.03, 0.17, 0.2)}"/></linearGradient>` +
      `<radialGradient id="hlGlow"><stop offset="0" stop-color="${col(1, 0.74, 0.46)}" stop-opacity=".55"/><stop offset=".5" stop-color="${col(1, 0.62, 0.4)}" stop-opacity=".2"/><stop offset="1" stop-color="${col(1, 0.6, 0.4)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="hlMist"><stop offset="0" stop-color="${col(0.93, 0.74, 0.66)}" stop-opacity=".7"/><stop offset=".6" stop-color="${col(0.9, 0.72, 0.66)}" stop-opacity=".3"/><stop offset="1" stop-color="${col(0.9, 0.72, 0.66)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="hlLamp"><stop offset="0" stop-color="${col(1, 0.66, 0.3)}" stop-opacity=".7"/><stop offset=".3" stop-color="${col(1, 0.6, 0.26)}" stop-opacity=".28"/><stop offset="1" stop-color="${col(1, 0.6, 0.26)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="hlStreak"><stop offset="0" stop-color="${col(1, 0.68, 0.34)}" stop-opacity=".75"/><stop offset="1" stop-color="${col(1, 0.62, 0.3)}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="hlSail" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${col(0.62, 0.14, 0.07)}"/><stop offset=".4" stop-color="${col(0.5, 0.08, 0.06)}"/><stop offset="1" stop-color="${col(0.74, 0.15, 0.08)}"/></linearGradient>` +
      `<linearGradient id="hlWetSail" gradientUnits="userSpaceOnUse" x1="0" y1="${f(Y(JUNK_Y))}" x2="0" y2="${f(Y(JUNK_Y) + 250)}"><stop offset="0" stop-color="${col(0.42, 0.08, 0.07)}" stop-opacity=".5"/><stop offset="1" stop-color="${col(0.3, 0.07, 0.07)}" stop-opacity=".04"/></linearGradient>` +
      `<linearGradient id="hlHat"><stop offset="0" stop-color="${col(0.96, 0.84, 0.6)}"/><stop offset="1" stop-color="${col(0.66, 0.54, 0.34)}"/></linearGradient>` +
      `<linearGradient id="hlPetal" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${col(1, 0.86, 0.46)}"/><stop offset="1" stop-color="${col(1, 0.52, 0.56)}"/></linearGradient>` +
      `<linearGradient id="hlCalm"><stop offset=".14" stop-color="#04080c" stop-opacity=".5"/><stop offset=".2" stop-color="#04080c" stop-opacity="0"/><stop offset=".26" stop-color="#04080c" stop-opacity="0"/><stop offset=".41" stop-color="#04080c" stop-opacity=".74"/><stop offset=".8" stop-color="#04080c" stop-opacity=".74"/><stop offset=".875" stop-color="#04080c" stop-opacity="0"/></linearGradient>` +
      grads,
    css:
      '@keyframes hl-waver{0%{opacity:1}100%{opacity:.78}}' +
      '@keyframes hl-wink{0%{opacity:1}100%{opacity:.35}}' +
      '@keyframes hl-drift{0%{transform:translateX(-110px)}100%{transform:translateX(110px)}}' +
      '@keyframes hl-ride{0%{transform:translateY(-1.6px)}100%{transform:translateY(1.6px)}}' +
      '@keyframes hl-glint{0%{opacity:0}33%{opacity:.75}66%{opacity:0}100%{opacity:0}}' +
      '@keyframes hl-float1{0%{transform:translate(0,-1.5px)}100%{transform:translate(60px,1.5px)}}' +
      '@keyframes hl-float2{0%{transform:translate(0,1.5px)}100%{transform:translate(46px,-1.5px)}}',
    body:
      `<rect width="${W}" height="${f(Y(HORIZON))}" fill="url(#hlSky)"/>` +
      `<ellipse cx="${f(XA(glowAt))}" cy="${f(Y(0.39))}" rx="${f(0.62 * H)}" ry="${f(0.36 * H)}" fill="url(#hlGlow)"/>` +
      `<g fill="${col(0.95, 0.95, 1)}">${stars}${winks}</g><g fill="${col(1, 0.62, 0.5)}">${clouds}</g>` +
      `<rect y="${f(Y(HORIZON))}" width="${W}" height="${f(H - Y(HORIZON))}" fill="url(#hlSea)"/>` +
      `<ellipse cx="${f(XA(glowAt))}" cy="${f(Y(HORIZON))}" rx="${f(0.3 * H)}" ry="${f(0.36 * H)}" fill="url(#hlGlow)" opacity=".5"/>` +
      farRows + mistFar + midIsles + mistLow +
      `<g fill="${col(1, 0.72, 0.5)}">${glints}</g>` +
      nearIsles + village + villageLamps + junk + boat + lanterns +
      `<rect width="${W}" height="${H}" fill="url(#hlCalm)"/>`,
  })
}
