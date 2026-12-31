// Da Nang Live's picture for wherever its shader (tools/shaders/da-nang-live.ts) does not
// play: the same night from the same measures, as flat shapes. My Khe Beach with its three
// coconut palms, a string of lamps, and three basket boats on the sand; the Son Tra peninsula
// under a full moon; the Dragon Bridge with the city's towers behind it and its mirror image in
// the river; and the Golden Bridge in its two stone hands on the ridge. The palms sway, the surf
// comes in, lamps waver, the dragon's lights go from gold to green to blue, and once a minute
// it breathes fire and then a fan of water, all in steps on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

// As in the shader.
const HORIZON = 0.4
const BRIDGE_Y = 0.33
const DECK = 0.392
const HEAD_X = 0.125
const HEAD_Y = DECK + 0.1
const ARCH = 0.15
const NECK = 0.07
const LONG = 0.67
const MOON_X = 0.2
const MOON_Y = 0.77
const GOLD_X = 0.122
const GOLD_Y = 0.672
const TIES = [[-0.021, 0.5], [0.04, 0.42], [0.154, 0.33]]
const WIDE = W / H
// Across the whole window, from the sidebar's edge, and from the right edge: all in window heights.
const XL = (x) => 0.165 * W + x * H
const XR = (x) => W - x * H
const Y = (v) => H - v * H
const col = (r, g, b) => '#' + [r, g, b].map((c) => Math.round(255 * Math.min(1, Math.max(0, c))).toString(16).padStart(2, '0')).join('')
const mix = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const fract = (v) => v - Math.floor(v)
const hash = (x, y) => fract(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453)
const n1 = (v) => +v.toFixed(1)
const pts = (list) => 'M' + list.map((q) => `${n1(q[0])} ${n1(q[1])}`).join('L') + 'z'
const line = (list) => 'M' + list.map((q) => `${n1(q[0])} ${n1(q[1])}`).join('L')
const shoreAt = (xl) => 0.3 * smooth(0.46, -0.25, xl) + 0.004 * Math.sin(xl * 21 + 1)
const spine = (s) => DECK + 0.022 - 0.046 * Math.cos((6.2832 * (s - NECK)) / ARCH) + 0.029 * smooth(NECK, 0, s) + 0.05 * smooth(LONG - 0.08, LONG, s)
const AMBER = col(1, 0.82, 0.5)
const GOLD = col(1, 0.74, 0.22)

export default function scene() {
  const rnd = rng(0xda0a)
  const moonX = XL(MOON_X)
  const moonY = Y(MOON_Y)

  // Stars, a few of them coming and going, and thin streaks of cloud by the moon.
  let stars = ''
  let winks = ''
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W
    const y = rnd() * H * 0.5
    if (Math.hypot(x - moonX, y - moonY) < 40) continue
    const star = `<circle cx="${n1(x)}" cy="${n1(y)}" r="${f(0.7 + rnd() * 0.9)}" opacity="${f(0.3 + 0.6 * rnd() * (1 - y / (H * 0.55)))}"/>`
    const beat = onTick(3 + rnd() * 4)
    if (i % 5 === 0) winks += `<g style="animation:dn-wink ${beat}s steps(${Math.round(beat * 10)},end) infinite alternate">${star}</g>`
    else stars += star
  }
  let clouds = ''
  for (let i = 0; i < 5; i++) clouds += `<ellipse cx="${n1(rnd() * W * 0.6)}" cy="${n1(Y(0.62 + rnd() * 0.25))}" rx="${n1(80 + rnd() * 130)}" ry="${n1(3 + rnd() * 4)}" opacity="${f(0.07 + 0.08 * rnd())}"/>`

  // The Son Tra peninsula across the bay, its mirror image, and the lights at its foot.
  const sonTra = []
  const sonTraWet = []
  for (let i = 0; i <= 60; i++) {
    const t = i / 60
    const xl = -0.34 + 0.68 * t
    const up = 0.003 + 0.088 * Math.sqrt(Math.max(Math.sin(Math.PI * t), 0)) * (0.82 + 0.18 * Math.sin(t * 8.5 + 0.8)) + 0.0025 * Math.sin((xl + 0.264) * 70)
    sonTra.push([XL(xl), Y(HORIZON + up)])
    sonTraWet.push([XL(xl), Y(HORIZON - up / 1.07)])
  }
  // A lamp at the water's edge: the lamp, its halo, and the long light it lays on the water.
  const lamp = (x, y, r, n, tint = 'dnLamp') =>
    `<g style="animation:dn-waver ${onTick(1.3 + 0.4 * (n % 4))}s steps(${Math.round(onTick(1.3 + 0.4 * (n % 4)) * 10)},end) infinite alternate">` +
    `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r * 5)}" fill="url(#${tint})"/><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${AMBER}"/>` +
    `<ellipse cx="${n1(x)}" cy="${n1(y + 19)}" rx="${n1(r * 1.5)}" ry="${n1(13 + r * 2)}" fill="url(#dnStreak)" opacity=".6"/></g>`
  let farLamps = ''
  for (let n = -6; n < 8; n++) {
    const xl = (n + 0.2 + 0.6 * hash(n, 2.2)) * 0.045
    const t = (xl + 0.34) / 0.68
    if (hash(n, 5.1) > 0.35 && t > 0.1 && t < 0.9) farLamps += lamp(XL(xl), Y(HORIZON + 0.006), 1.6, n + 6)
  }

  // The ridge behind the city with the Marble Mountains on its skyline, and where the land begins.
  const landAt = (xr) => Math.min(smooth(0.99, 0.93, xr), smooth(0.3, 0.38, 0.835 * WIDE - xr))
  const ridgeAt = (xr) => landAt(xr) * (0.05 + 0.262 * smooth(0.58, 0, xr) + 0.012 * Math.sin(xr * 31 + 2) + 0.005 * Math.sin(xr * 83) + 0.055 * smooth(0.35, 1, Math.sin(xr * 12.5 + 0.5)) * smooth(0.5, 0.62, xr))
  const ridge = []
  for (let xr = -0.01; xr <= 1.0; xr += 0.008) ridge.push([XR(xr), Y(HORIZON + ridgeAt(Math.max(xr, 0)))])
  const ridgePath = pts([...ridge, [XR(1.0), Y(HORIZON)], [XR(-0.01), Y(HORIZON)]])

  // The Golden Bridge: two stone hands and a thin gold walkway in a shallow arc with its lamps.
  const G = (gx, gy) => [XR(GOLD_X - gx * 1.3), Y(GOLD_Y + gy * 1.3)]
  const rodLine = (to, ax, ay, bx, by, ra, rb, scale = 1) => { const a = to(ax, ay); const b = to(bx, by); return `<path d="M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}" stroke-width="${n1((ra + rb) * H * scale)}"/>` }
  const hand = (cx, side) => {
    let out = rodLine(G, cx, -0.044, cx, -0.012, 0.0085, 0.0125, 1.3) + rodLine(G, cx, -0.012, cx, -0.003, 0.0145, 0.0165, 1.3)
    for (let k = 0; k < 4; k++) {
      const off = (k - 1.5) * 0.0092
      out += rodLine(G, cx + off, -0.004, cx + off * 1.25 - side * 0.002, 0.027 + 0.005 * (1.5 - Math.abs(k - 1.5)), 0.0034, 0.0025, 1.3)
    }
    return out + rodLine(G, cx - side * 0.013, -0.014, cx - side * 0.027, 0.008, 0.0038, 0.0026, 1.3)
  }
  const walk = []
  let walkLamps = ''
  for (let i = 0; i <= 24; i++) { const gx = -0.086 + (0.172 * i) / 24; walk.push(G(gx, 0.0125 - 1.5 * gx * gx)) }
  for (let k = -9; k <= 9; k++) { const gx = k * 0.0085; const [x, y] = G(gx, 0.0125 - 1.5 * gx * gx + 0.0052); walkLamps += `<circle cx="${n1(x)}" cy="${n1(y)}" r="1.7"/>` }
  const goldenBridge =
    `<g stroke="url(#dnStone)" stroke-linecap="round" fill="none">${hand(-0.04, 1)}${hand(0.038, -1)}</g>` +
    `<path d="${line(walk)}" stroke="${col(1, 0.7, 0.25)}" stroke-width="16" stroke-linecap="round" fill="none" opacity=".16"/>` +
    `<path d="${line(walk)}" stroke="${col(0.74, 0.53, 0.17)}" stroke-width="7" stroke-linecap="round" fill="none"/>` +
    `<g fill="${col(1, 0.86, 0.5)}" style="animation:dn-waver ${onTick(1.7)}s steps(17,end) infinite alternate">${walkLamps}</g>`

  // The city along the far bank: two rows of towers, their lit windows, and their mirror images.
  const tallestAt = (xr) => landAt(xr) * (0.045 + 0.17 * smooth(0.145, 0.225, xr) * smooth(0.54, 0.32, xr) + 0.035 * smooth(0.95, 0.5, xr))
  let towers = ''
  let towersWet = ''
  let warm = ''
  let cool = ''
  const row = (plot, seed, fill, lights) => {
    let walls = ''
    for (let n = 0; (n + 0.5) * plot < 1.0; n++) {
      const cx = (n + 0.5) * plot
      const half = plot * (0.3 + 0.17 * hash(n, seed))
      const tall = tallestAt(cx) * (0.4 + 0.6 * hash(n, seed + 3.3))
      if (tall < 0.004) continue
      walls += `M${n1(XR(cx + half))} ${n1(Y(HORIZON + tall))}h${n1(2 * half * H)}v${n1(tall * H + 2)}h${n1(-2 * half * H)}z`
      towersWet += `M${n1(XR(cx + half))} ${n1(Y(HORIZON))}h${n1(2 * half * H)}v${n1((tall * H) / 1.07)}h${n1(-2 * half * H)}z`
      // Fewer windows are lit behind the chat, where the picture is dim anyway.
      const share = lights * (cx > 0.55 ? 0.55 : 1)
      for (let c = 0; (c + 1) * 0.0046 < 2 * half - 0.001; c++) {
        const last = [-1, -1]
        const run = ['', '']
        for (let fl = 1; (fl + 1) * 0.0064 < tall - 0.004; fl++) {
          if (hash(c + n * 17, fl + seed * 13) <= 0.52 || rnd() > share) continue
          const k = hash(fl + n, c + 9) > 0.72 ? 1 : 0
          run[k] += (last[k] < 0 ? `M${n1(XR(cx - half + (c + 0.78) * 0.0046))} ${n1(Y(HORIZON + (fl + 0.75) * 0.0064))}` : `m0${n1(-6.4 * (fl - last[k]))}`) + 'h3v3h-3z'
          last[k] = fl
        }
        warm += run[0]
        cool += run[1]
      }
    }
    towers += `<path d="${walls}" fill="${fill}"/>`
  }
  row(0.041, 7.7, col(0.05, 0.058, 0.1), 0.6)
  row(0.029, 2.3, col(0.028, 0.033, 0.06), 1)
  const bankFrom = XR(0.95)
  const city =
    towers + `<path d="${warm}" fill="${col(1, 0.78, 0.46)}"/><path d="${cool}" fill="${col(0.72, 0.88, 1)}"/>` +
    `<g style="animation:dn-waver ${onTick(2.3)}s steps(23,end) infinite alternate">` +
    `<path d="M${n1(bankFrom)} ${n1(Y(HORIZON) + 14)}H${W}" stroke="url(#dnBank)" stroke-width="30" stroke-dasharray="3 16" fill="none"/>` +
    `<path d="M${n1(bankFrom)} ${n1(Y(HORIZON + 0.0035))}H${W}" stroke="${AMBER}" stroke-width="2.8" stroke-dasharray="2.8 16.2" stroke-linecap="round" fill="none"/></g>`

  // The Dragon Bridge. D turns the shader's measures (from the right edge, and up) into points.
  const D = (xr, v) => [XR(xr), Y(v)]
  const END = Math.min(HEAD_X + LONG + 0.12, 0.835 * WIDE - 0.4)
  const headland = []
  for (let xr = END - 0.03; xr <= END + 0.16; xr += 0.01) headland.push(D(xr, BRIDGE_Y + (DECK + 0.004 - BRIDGE_Y) * smooth(END + 0.155, END + 0.045, xr)))
  let piers = ''
  for (let k = -1; NECK + k * ARCH < LONG + 0.05; k++) {
    const at = HEAD_X + NECK + k * ARCH
    piers += `M${n1(XR(at + 0.0065))} ${n1(Y(DECK - 0.008))}h13v${n1((DECK - 0.008 - BRIDGE_Y - 0.008) * H)}h5.5v10h-24v-10h5.5z`
  }
  // The dragon's body as one shape that follows its spine, thinning into the tail.
  const body = []
  const belly = []
  const mid = []
  for (let s = 0; s <= LONG + 0.0001; s += 0.0085) {
    const slope = (spine(s + 0.004) - spine(s - 0.004)) / 0.008
    const thick = (0.0072 + 0.0022 * smooth(NECK, 0, s)) * smooth(LONG, LONG - 0.1, s)
    const len = Math.hypot(1, slope)
    const nx = (-slope / len) * thick
    const ny = (1 / len) * thick
    body.push(D(HEAD_X + s + nx, spine(s) + ny))
    belly.push(D(HEAD_X + s - nx, spine(s) - ny))
    mid.push(D(HEAD_X + s, spine(s)))
  }
  const bodyPath = pts([...body, ...belly.reverse()])
  // Its head, facing right: skull and upper jaw, lower jaw, crest, the curl on its snout, beard.
  const HD = (hx, hy) => [XR(HEAD_X - hx), Y(HEAD_Y + hy)]
  const headRods =
    rodLine(HD, -0.008, 0.004, 0.034, 0.004, 0.0095, 0.0036) + rodLine(HD, -0.002, -0.007, 0.028, -0.0135, 0.0042, 0.0022) +
    rodLine(HD, 0.002, 0.011, -0.022, 0.034, 0.0034, 0.0008) + rodLine(HD, -0.006, 0.008, -0.034, 0.02, 0.0034, 0.0008) +
    rodLine(HD, -0.008, 0, -0.032, 0.004, 0.003, 0.0008) + rodLine(HD, 0.032, 0.006, 0.047, 0.022, 0.0022, 0.0009) +
    rodLine(HD, 0.004, -0.011, -0.012, -0.027, 0.003, 0.0008) + rodLine(HD, 0.014, -0.014, 0.006, -0.03, 0.0026, 0.0008)
  const hue = `style="animation:dn-hue 66s steps(660,end) infinite"`
  const dragonShape = () => `<g fill="${GOLD}" stroke="${GOLD}" stroke-linecap="round" ${hue}><path d="${bodyPath}" stroke="none"/>${headRods}</g>`
  let hangers = ''
  for (let s = NECK * 0.5 + 0.00625; s < LONG - 0.05; s += 0.0125) if (spine(s) - 0.006 > DECK) hangers += `M${n1(XR(HEAD_X + s))} ${n1(Y(spine(s) - 0.006))}V${n1(Y(DECK))}`
  const deckX = XR(END)
  const eye = HD(0.013, 0.0065)
  const deckLamps =
    `<path d="M${n1(deckX)} ${n1(Y(DECK + 0.0065))}H${W}" stroke="${col(0.2, 0.2, 0.25)}" stroke-width="13" stroke-dasharray="1 30" fill="none"/>` +
    `<path d="M${n1(deckX)} ${n1(Y(DECK + 0.0145))}H${W}" stroke="${col(1, 0.92, 0.72)}" stroke-width="4" stroke-dasharray="4 27" stroke-linecap="round" fill="none"/>`
  const bridge =
    `<path d="${pts([...headland, D(END + 0.16, BRIDGE_Y), D(END - 0.03, BRIDGE_Y)])}" fill="${col(0.035, 0.04, 0.06)}"/>` +
    `<path d="${piers}" fill="url(#dnPier)"/>` + dragonShape() +
    `<path d="${line(mid)}" stroke="${col(0.16, 0.11, 0.04)}" stroke-width="15" stroke-dasharray="2.2 4" fill="none" opacity=".34"/>` +
    `<path d="${hangers}" stroke="${col(0.3, 0.24, 0.1)}" stroke-width="1.6" fill="none" opacity=".55"/>` +
    `<rect x="${n1(deckX)}" y="${n1(Y(DECK))}" width="${n1(W - deckX)}" height="9" fill="${col(0.04, 0.045, 0.075)}"/>` +
    `<rect x="${n1(deckX)}" y="${n1(Y(DECK) - 6)}" width="${n1(W - deckX)}" height="28" fill="url(#dnBlue)"/>` +
    `<rect x="${n1(deckX)}" y="${n1(Y(DECK - 0.0058))}" width="${n1(W - deckX)}" height="2.4" fill="${col(0.3, 0.55, 1)}"/>` +
    `<g style="animation:dn-waver ${onTick(1.9)}s steps(19,end) infinite alternate">${deckLamps}</g>` +
    `<circle cx="${n1(eye[0])}" cy="${n1(eye[1])}" r="2.4" fill="${col(1, 0.96, 0.75)}"/>`
  // Its mirror image in the river, the blue of the deck's lights, and the lamps' long light.
  const flip = `matrix(1 0 0 ${f(-1 / 1.07)} 0 ${n1(Y(BRIDGE_Y) * (1 + 1 / 1.07))})`
  const bridgeWet =
    `<g transform="${flip}" opacity=".36"><path d="${piers}" fill="${col(0.1, 0.14, 0.3)}"/>${dragonShape()}` +
    `<rect x="${n1(deckX)}" y="${n1(Y(DECK))}" width="${n1(W - deckX)}" height="9" fill="${col(0.03, 0.035, 0.06)}"/>` +
    `<rect x="${n1(deckX)}" y="${n1(Y(DECK - 0.0058))}" width="${n1(W - deckX)}" height="3" fill="${col(0.3, 0.55, 1)}"/></g>` +
    `<rect x="${n1(deckX)}" y="${n1(Y(BRIDGE_Y - 0.03))}" width="${n1(W - deckX)}" height="${n1(0.075 * H)}" fill="url(#dnBlueWet)"/>` +
    `<path d="M${n1(deckX)} ${n1(Y(BRIDGE_Y - 0.085))}H${W}" stroke="url(#dnDeckWet)" stroke-width="70" stroke-dasharray="3 28" fill="none" opacity=".4"/>`

  // The dragon's breath, once a minute: a plume of fire that climbs as it goes, its light on
  // the river, and after it a fan of water that falls away. With motion off the fire shows.
  const mouth = [XR(HEAD_X - 0.03), Y(HEAD_Y - 0.004)]
  const F = (along, across) => [mouth[0] + (along * 0.788 - across * 0.616) * H, mouth[1] - (along * 0.616 + across * 0.788) * H]
  const flame = (long, fat, wave) => {
    const over = []
    const under = []
    for (let i = 0; i <= 22; i++) {
      const t = i / 22
      const along = t * long
      const width = (0.004 + 0.046 * Math.sqrt(t) * (1 - 0.62 * t)) * fat * (i === 22 ? 0.1 : 1)
      const lick = 0.22 * width * Math.sin(t * 11 + wave) * t
      over.push(F(along, 1.2 * along * along + width + lick))
      under.push(F(along, 1.2 * along * along - width + lick * 0.6))
    }
    return pts([...over, ...under.reverse()])
  }
  const glare = [XR(0.06), Y(BRIDGE_Y - 0.07)]
  const fire =
    `<g style="animation:dn-fire 60s steps(600,end) infinite">` +
    `<circle cx="${n1(F(0.06, 0.02)[0])}" cy="${n1(F(0.06, 0.02)[1])}" r="150" fill="url(#dnFireGlow)"/>` +
    `<ellipse cx="${n1(glare[0])}" cy="${n1(glare[1])}" rx="150" ry="95" fill="url(#dnFireGlow)" opacity=".7"/>` +
    `<g style="transform-box:view-box;transform-origin:${n1(mouth[0])}px ${n1(mouth[1])}px;animation:dn-lick ${onTick(0.7)}s steps(7,end) infinite alternate">` +
    `<path d="${flame(0.125, 1, 0)}" fill="${col(0.95, 0.24, 0.04)}" opacity=".9"/><path d="${flame(0.112, 0.7, 1.4)}" fill="${col(1, 0.56, 0.08)}"/>` +
    `<path d="${flame(0.09, 0.4, 2.6)}" fill="${col(1, 0.9, 0.5)}"/></g></g>`
  const fan = []
  const fanLow = []
  let streams = ''
  for (let i = 0; i <= 14; i++) {
    const dx = (0.116 * i) / 14
    fan.push([mouth[0] + dx * H, mouth[1] - (0.72 * dx - 6 * dx * dx) * H])
    fanLow.push([mouth[0] + dx * H, mouth[1] - (-0.1 * dx - 6 * dx * dx) * H])
  }
  for (const slope of [0.6, 0.42, 0.24, 0.06]) {
    const stream = []
    for (let i = 1; i <= 14; i++) { const dx = (0.112 * i) / 14; stream.push([mouth[0] + dx * H, mouth[1] - (slope * dx - 6 * dx * dx) * H]) }
    streams += line(stream)
  }
  const spray =
    `<g opacity="0" style="animation:dn-spray 60s steps(600,end) infinite">` +
    `<path d="${pts([...fan, ...fanLow.reverse()])}" fill="url(#dnSpray)"/><path d="${streams}" stroke="${col(0.86, 0.93, 1)}" stroke-width="2" stroke-dasharray="7 5" fill="none" opacity=".7"/></g>`

  // The moon's path on the sea: short dashes, in three lots that take turns.
  const dashes = (count) => {
    let out = ''
    for (let i = 0; i < count; i++) {
      const depth = Math.pow(rnd(), 0.8) * (HORIZON - 0.03)
      const xl = MOON_X + (rnd() + rnd() + rnd() - 1.5) * Math.sqrt(0.0014 + depth * depth * 0.4) * 1.2
      const v = HORIZON - 0.004 - depth
      if (v < shoreAt(xl) + 0.012) continue
      out += `<ellipse cx="${n1(XL(xl))}" cy="${n1(Y(v))}" rx="${n1(3 + depth * 34 * (0.5 + rnd()))}" ry="${n1(0.7 + depth * 3)}"/>`
    }
    return out
  }
  const glints = [0, 1, 2].map((n) => `<g opacity=".3" style="animation:dn-glint ${onTick(2.4)}s steps(24,end) ${f(-0.8 * n)}s infinite">${dashes(44)}</g>`).join('')

  // My Khe Beach: the sand, darker where it is wet, lines of surf that come in along it, and
  // three round basket boats.
  const shore = []
  const dryLine = []
  for (let i = 0; i <= 48; i++) {
    const xl = -0.27 + (0.74 * i) / 48
    shore.push([XL(xl), Y(shoreAt(xl))])
    dryLine.push([XL(xl) - 12, Y(shoreAt(xl) - 0.04)])
  }
  const foam = (off, wobble) => line(shore.map((q, i) => [q[0] + off * 0.45, q[1] - off + 3 * Math.sin(i * wobble)]))
  const surf =
    `<path d="${foam(0, 0.9)}" stroke="${col(0.84, 0.92, 0.96)}" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="90 7 34 5 150 9" fill="none" opacity=".75" style="animation:dn-swash ${onTick(6.2)}s steps(62,end) infinite alternate"/>` +
    [0, 1, 2].map((n) => `<path d="${foam(0, 0.5 + 0.2 * n)}" stroke="${col(0.82, 0.9, 0.95)}" stroke-width="${f(2.4 + n * 0.4)}" stroke-linecap="round" stroke-dasharray="${70 + n * 23} ${16 + n * 5} ${38 - n * 6} 11" fill="none" opacity="0" style="animation:dn-surf ${onTick(14.4)}s steps(144,end) ${f(-4.8 * n)}s infinite"/>`).join('')
  const sand =
    `<path d="${pts([...shore, [W * 0.62, H + 2], [-2, H + 2], [-2, shore[0][1]]])}" fill="${col(0.14, 0.165, 0.21)}"/>` +
    `<path d="${pts([...dryLine, [W * 0.6, H + 2], [-2, H + 2], [-2, dryLine[0][1]]])}" fill="url(#dnSand)"/>`
  const boat = (cx, cy, half, tipX, tipY) => {
    const h = half * H
    const turn = (-Math.atan2(tipY, tipX) * 180) / Math.PI
    return (
      `<ellipse cx="${n1(XL(cx))}" cy="${n1(Y(cy - 0.5 * half))}" rx="${n1(h * 1.1)}" ry="${n1(h * 0.24)}" fill="${col(0.03, 0.035, 0.05)}" opacity=".45"/>` +
      `<g transform="translate(${n1(XL(cx))} ${n1(Y(cy))}) rotate(${f(turn)})">` +
      `<path d="M${n1(-h)} 0A${n1(h)} ${n1(h * 0.68)} 0 0 0 ${n1(h)} 0z" fill="url(#dnWeave)"/>` +
      `<ellipse rx="${n1(h)}" ry="${n1(h * 0.36)}" fill="url(#dnBoat)" stroke="${col(0.5, 0.45, 0.32)}" stroke-width="2.2"/></g>`
    )
  }
  const boats = boat(0.062, 0.088, 0.04, 0.97, 0.243) + boat(0.178, 0.052, 0.046, 0.966, -0.259) + boat(0.262, 0.024, 0.036, 0.99, 0.141)

  // The coconut palms: a trunk that leans and widens at its foot, nine fronds with their
  // leaflets hanging from the rib, and a cluster of nuts. Each sways a little about its foot.
  const FRONDS = [[0.96, 0.3, 1, 0.8], [0.72, 0.7, 0.94, 0.92], [0.36, 0.93, 0.86, 1], [-0.34, 0.94, 0.88, 0.98], [-0.7, 0.71, 0.96, 0.88], [-0.95, 0.31, 1.02, 0.78], [0.97, -0.24, 0.86, 0.62], [-0.96, -0.27, 0.9, 0.64], [0.9, 0.02, 1.08, 0.72]]
  const palm = (topX, topY, lean, tall, long, n) => {
    const left = []
    const right = []
    for (let i = 0; i <= 16; i++) {
      const t = i / 16
      const midX = topX - lean * (1 - t * t)
      const thick = 0.0095 - 0.004 * t + 0.007 * Math.exp(-t * 22)
      left.push([XL(midX - thick), Y(topY - tall + t * tall)])
      right.push([XL(midX + thick), Y(topY - tall + t * tall)])
    }
    let ribs = ''
    let leaves = ''
    let blades = ''
    for (const [fx, fy, fz, fw] of FRONDS) {
      const reach = long * fz
      const rib = []
      for (let i = 0; i <= 12; i++) {
        const s = i / 12
        rib.push([XL(topX + reach * fx * s), Y(topY + reach * (s * fy - fw * s * s))])
      }
      ribs += line(rib)
      const hem = rib.map((q, i) => [q[0], q[1] + (reach * 1.5 * (i / 12) * (1 - i / 12) + 0.003) * H * 0.9])
      blades += pts([...rib, ...hem.reverse()])
      for (let i = 1; i < 20; i++) {
        const s = i / 20
        const x = XL(topX + reach * fx * s)
        const y = Y(topY + reach * (s * fy - fw * s * s))
        leaves += `M${n1(x)} ${n1(y)}l${n1(-2.5 * Math.sign(fx))} ${n1((reach * 1.5 * s * (1 - s) + 0.003) * H)}`
      }
    }
    const foot = [XL(topX - lean), Y(topY - tall)]
    const beat = onTick(5.2 + n * 0.9)
    return (
      `<g style="transform-box:view-box;transform-origin:${n1(foot[0])}px ${n1(foot[1])}px;animation:dn-sway ${beat}s steps(${Math.round(beat * 10)},end) ${f(-1.3 * n)}s infinite alternate">` +
      `<path d="${pts([...left, ...right.reverse()])}" fill="url(#dnTrunk)"/>` +
      `<path d="${blades}" fill="${col(0.03, 0.046, 0.05)}" opacity=".8"/>` +
      `<path d="${leaves}" stroke="${col(0.09, 0.125, 0.115)}" stroke-width="3.6" fill="none"/>` +
      `<path d="${ribs}" stroke="${col(0.17, 0.215, 0.195)}" stroke-width="4" stroke-linecap="round" fill="none"/>` +
      `<g fill="${col(0.05, 0.07, 0.075)}"><circle cx="${n1(XL(topX - 0.007))}" cy="${n1(Y(topY - 0.011))}" r="6.2"/><circle cx="${n1(XL(topX + 0.006))}" cy="${n1(Y(topY - 0.013))}" r="6"/><circle cx="${n1(XL(topX))}" cy="${n1(Y(topY - 0.004))}" r="9"/></g></g>`
    )
  }
  const palms = palm(0.022, 0.8, 0.06, 0.64, 0.13, 0) + palm(0.232, 0.5, 0.114, 0.39, 0.11, 2) + palm(0.128, 0.655, 0.123, 0.505, 0.125, 1)
  // The string of lamps from palm to palm.
  let wire = ''
  let bulbs = ''
  const strung = (a, b, sag, count) => {
    wire += `M${n1(XL(a[0]))} ${n1(Y(a[1]))}Q${n1(XL((a[0] + b[0]) / 2))} ${n1(Y((a[1] + b[1]) / 2 - 2 * sag))} ${n1(XL(b[0]))} ${n1(Y(b[1]))}`
    for (let k = 0; k < count; k++) {
      const q = (k + 0.5) / count
      const x = XL(mix(a[0], b[0], q))
      const y = Y(mix(a[1], b[1], q) - sag * 4 * q * (1 - q) - 0.0055)
      bulbs += `<circle cx="${n1(x)}" cy="${n1(y)}" r="17" fill="url(#dnLamp)"/><circle cx="${n1(x)}" cy="${n1(y)}" r="3.4" fill="${col(1, 0.8, 0.46)}"/>`
    }
  }
  strung(TIES[0], TIES[1], 0.014, 4)
  strung(TIES[1], TIES[2], 0.024, 7)
  const string = `<path d="${wire}" stroke="${col(0.04, 0.05, 0.06)}" stroke-width="2.2" fill="none"/><g style="animation:dn-waver ${onTick(1.5)}s steps(15,end) infinite alternate">${bulbs}</g>`

  const stone = col(0.27, 0.29, 0.28)
  return svgDoc({
    defs:
      `<linearGradient id="dnSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.014, 0.026, 0.075)}"/><stop offset=".5" stop-color="${col(0.034, 0.058, 0.126)}"/><stop offset=".83" stop-color="${col(0.071, 0.114, 0.205)}"/><stop offset="1" stop-color="${col(0.11, 0.17, 0.28)}"/></linearGradient>` +
      `<linearGradient id="dnSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.069, 0.115, 0.19)}"/><stop offset=".35" stop-color="${col(0.035, 0.07, 0.125)}"/><stop offset="1" stop-color="${col(0.013, 0.039, 0.07)}"/></linearGradient>` +
      `<radialGradient id="dnTown"><stop offset="0" stop-color="${col(0.5, 0.3, 0.45)}" stop-opacity=".62"/><stop offset=".5" stop-color="${col(0.36, 0.22, 0.4)}" stop-opacity=".26"/><stop offset="1" stop-color="${col(0.3, 0.2, 0.4)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="dnMoon"><stop offset="0" stop-color="${col(0.6, 0.72, 0.9)}" stop-opacity=".34"/><stop offset=".4" stop-color="${col(0.4, 0.52, 0.8)}" stop-opacity=".14"/><stop offset="1" stop-color="${col(0.3, 0.4, 0.7)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="dnLamp"><stop offset="0" stop-color="${col(1, 0.7, 0.35)}" stop-opacity=".62"/><stop offset=".35" stop-color="${col(1, 0.62, 0.28)}" stop-opacity=".22"/><stop offset="1" stop-color="${col(1, 0.6, 0.26)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="dnStreak"><stop offset="0" stop-color="${col(1, 0.72, 0.4)}" stop-opacity=".6"/><stop offset="1" stop-color="${col(1, 0.62, 0.3)}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="dnFireGlow"><stop offset="0" stop-color="${col(1, 0.5, 0.12)}" stop-opacity=".5"/><stop offset=".5" stop-color="${col(1, 0.42, 0.1)}" stop-opacity=".16"/><stop offset="1" stop-color="${col(1, 0.4, 0.1)}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="dnBank" gradientUnits="userSpaceOnUse" x1="0" y1="${n1(Y(HORIZON))}" x2="0" y2="${n1(Y(HORIZON) + 30)}"><stop offset="0" stop-color="${col(1, 0.7, 0.35)}" stop-opacity=".55"/><stop offset="1" stop-color="${col(1, 0.66, 0.3)}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="dnDeckWet" gradientUnits="userSpaceOnUse" x1="0" y1="${n1(Y(BRIDGE_Y - 0.05))}" x2="0" y2="${n1(Y(BRIDGE_Y - 0.12))}"><stop offset="0" stop-color="${col(1, 0.8, 0.5)}" stop-opacity=".42"/><stop offset="1" stop-color="${col(1, 0.74, 0.44)}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="dnBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.2, 0.42, 1)}" stop-opacity="0"/><stop offset=".45" stop-color="${col(0.2, 0.42, 1)}" stop-opacity=".34"/><stop offset="1" stop-color="${col(0.2, 0.42, 1)}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="dnBlueWet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.2, 0.42, 1)}" stop-opacity="0"/><stop offset=".4" stop-color="${col(0.2, 0.42, 1)}" stop-opacity=".26"/><stop offset="1" stop-color="${col(0.2, 0.42, 1)}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="dnPier" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.12, 0.19, 0.44)}"/><stop offset="1" stop-color="${col(0.07, 0.09, 0.14)}"/></linearGradient>` +
      `<linearGradient id="dnStone" gradientUnits="userSpaceOnUse" x1="0" y1="${n1(Y(GOLD_Y - 0.026 * 1.3))}" x2="0" y2="${n1(Y(GOLD_Y - 0.046 * 1.3))}"><stop offset="0" stop-color="${stone}"/><stop offset="1" stop-color="${stone}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="dnSpray" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${col(0.84, 0.92, 1)}" stop-opacity=".1"/><stop offset=".35" stop-color="${col(0.78, 0.89, 1)}" stop-opacity=".5"/><stop offset="1" stop-color="${col(0.75, 0.88, 1)}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="dnSand" gradientUnits="userSpaceOnUse" x1="0" y1="${n1(Y(0.24))}" x2="${n1(XL(0.3))}" y2="${H}"><stop offset="0" stop-color="${col(0.33, 0.305, 0.285)}"/><stop offset="1" stop-color="${col(0.42, 0.39, 0.355)}"/></linearGradient>` +
      `<linearGradient id="dnTrunk"><stop offset="0" stop-color="${col(0.06, 0.08, 0.085)}"/><stop offset="1" stop-color="${col(0.16, 0.2, 0.18)}"/></linearGradient>` +
      `<linearGradient id="dnBoat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.1, 0.28, 0.31)}"/><stop offset="1" stop-color="${col(0.05, 0.15, 0.17)}"/></linearGradient>` +
      `<linearGradient id="dnWeave"><stop offset="0" stop-color="${col(0.15, 0.115, 0.07)}"/><stop offset="1" stop-color="${col(0.27, 0.215, 0.145)}"/></linearGradient>` +
      `<linearGradient id="dnCalm"><stop offset=".14" stop-color="#04060c" stop-opacity=".5"/><stop offset=".2" stop-color="#04060c" stop-opacity="0"/><stop offset=".26" stop-color="#04060c" stop-opacity="0"/><stop offset=".41" stop-color="#04060c" stop-opacity=".74"/><stop offset=".8" stop-color="#04060c" stop-opacity=".74"/><stop offset=".875" stop-color="#04060c" stop-opacity="0"/></linearGradient>`,
    css:
      '@keyframes dn-waver{0%{opacity:1}100%{opacity:.78}}' +
      '@keyframes dn-wink{0%{opacity:1}100%{opacity:.35}}' +
      '@keyframes dn-glint{0%{opacity:0}33%{opacity:.75}66%{opacity:0}100%{opacity:0}}' +
      '@keyframes dn-sway{0%{transform:rotate(-.7deg)}100%{transform:rotate(.9deg)}}' +
      '@keyframes dn-swash{0%{transform:translate(0,0)}100%{transform:translate(-7px,12px)}}' +
      '@keyframes dn-surf{0%{transform:translate(56px,-118px);opacity:0}30%{opacity:.16}85%{opacity:.6}100%{transform:translate(0,0);opacity:0}}' +
      `@keyframes dn-hue{0%{fill:#528fff;stroke:#528fff}3.8%{fill:#528fff;stroke:#528fff}12.1%{fill:${GOLD};stroke:${GOLD}}37.1%{fill:${GOLD};stroke:${GOLD}}45.5%{fill:#4df280;stroke:#4df280}70.5%{fill:#4df280;stroke:#4df280}78.8%{fill:#528fff;stroke:#528fff}100%{fill:#528fff;stroke:#528fff}}` +
      '@keyframes dn-fire{0%{opacity:0}34.9%{opacity:0}35.6%{opacity:1}42%{opacity:1}42.9%{opacity:0}100%{opacity:0}}' +
      '@keyframes dn-spray{0%{opacity:0}42.4%{opacity:0}43.4%{opacity:.85}47.2%{opacity:.85}48.7%{opacity:0}100%{opacity:0}}' +
      '@keyframes dn-lick{0%{transform:scale(1,1)}100%{transform:scale(1.07,.9)}}',
    body:
      `<rect width="${W}" height="${n1(Y(HORIZON))}" fill="url(#dnSky)"/>` +
      `<ellipse cx="${W}" cy="${n1(Y(HORIZON))}" rx="${n1(1.15 * H)}" ry="${n1(0.42 * H)}" fill="url(#dnTown)"/>` +
      `<circle cx="${n1(moonX)}" cy="${n1(moonY)}" r="${n1(0.26 * H)}" fill="url(#dnMoon)"/>` +
      `<g fill="${col(0.95, 0.96, 1)}">${stars}${winks}</g><g fill="${col(0.5, 0.6, 0.8)}">${clouds}</g>` +
      `<circle cx="${n1(moonX)}" cy="${n1(moonY)}" r="24" fill="${col(0.97, 0.94, 0.84)}"/><circle cx="${n1(moonX - 6)}" cy="${n1(moonY - 5)}" r="8" fill="${col(0.9, 0.87, 0.78)}" opacity=".7"/><circle cx="${n1(moonX + 8)}" cy="${n1(moonY + 7)}" r="5" fill="${col(0.9, 0.87, 0.78)}" opacity=".6"/>` +
      `<rect y="${n1(Y(HORIZON))}" width="${W}" height="${n1(H - Y(HORIZON))}" fill="url(#dnSea)"/>` +
      `<ellipse cx="${W}" cy="${n1(Y(HORIZON))}" rx="${n1(0.9 * H)}" ry="${n1(0.3 * H)}" fill="url(#dnTown)" opacity=".4"/>` +
      `<path d="${pts([...sonTraWet, [XL(0.34), Y(HORIZON)], [XL(-0.34), Y(HORIZON)]])}" fill="${col(0.02, 0.04, 0.06)}" opacity=".55"/>` +
      `<path d="${pts([...sonTra, [XL(0.34), Y(HORIZON)], [XL(-0.34), Y(HORIZON)]])}" fill="${col(0.034, 0.055, 0.076)}"/>` + farLamps +
      `<path d="${ridgePath}" fill="${col(0.03, 0.036, 0.062)}"/>` + goldenBridge +
      `<path d="${towersWet}" fill="${col(0.03, 0.04, 0.07)}" opacity=".5"/>` + city +
      `<g fill="${col(0.84, 0.88, 0.9)}">${glints}</g>` +
      bridgeWet + bridge + fire + spray +
      sand + surf + boats + palms + string +
      `<rect width="${W}" height="${H}" fill="url(#dnCalm)"/>`,
  })
}
