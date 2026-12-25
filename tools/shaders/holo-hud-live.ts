// Holo HUD Live. A hologram display projected in a dark room, the kind a science fiction pilot
// reads at a glance. Left of the chat a dial of rings turns, each at its own pace and some
// against the others, inside a fixed ring of ticks, with a radar arm sweeping round and three
// contacts that light as it passes. Under it a bar chart keeps moving, a waveform runs, and rows
// of readout change. Right of the chat a wireframe globe turns with two satellites on tilted
// orbits, a cluster of hexagon cells lights up one after another, and a gauge needle rides its
// arc. A spectrum and a timeline run along the foot, and one very large, very faint ring sits
// behind the chat, so it all reads as one instrument. Everything is thin cyan light with a soft
// bloom, and the few things that want attention are amber.
// A pointer gets a targeting reticle with a dashed line to the nearest instrument, and what is
// near it brightens. A press is a lock-on: a ring snaps in on the spot, a shock ring spreads,
// and every turning ring spins a whole turn and settles.
// The parts that never move are drawn once, sharp, with their glow. The parts that move are
// drawn each frame a little smaller, two small buffers gather their light into a near glow and
// a far one, and the picture adds it all together.
import { abs, atan, buffer, clamp, cos, exp, floor, fract, max, min, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'

const TAU = 6.28318
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// Placed from the middle of the chat (0.58 of the width) across, in window heights, and up.
const MIDDLE = 0.58
const DIAL_X = -0.532
const DIAL_Y = 0.768
const GLOBE_X = 0.536
const GLOBE_Y = 0.765
const GLOBE = 0.098
const CELLS_X = 0.536
const CELLS_Y = 0.478
const CELL = 0.036
const GAUGE_X = 0.536
const GAUGE_Y = 0.222
// How large the moving parts are drawn, against the window.
const LIVE = 0.62
// The radar's three contacts: across and up from the middle of the dial, and where round the
// dial each is, as a share of a turn.
const CONTACTS = table([[0.0246, 0.0262, 0.13], [-0.053, 0.021, 0.44], [0, -0.078, 0.75]])

// A line of light. `d` is the distance to its middle, `half` its half width, `aa` about one
// pixel.
const thin = (d: number, half: number, aa: number) => clamp(0.5 - (abs(d) - half) / aa, 0, 1)
// The same with a soft bloom to both sides, for the parts that are drawn once.
const line = (d: number, half: number, aa: number) => {
  const off = abs(d) - half
  return clamp(0.5 - off / aa, 0, 1) + 0.3 * exp(-max(off, 0) / 0.0046)
}
// A ring broken into equal parts: 1 on the lit share of each part. `turn` is the angle as a
// share of a full turn, `long` the length of one part.
const runs = (turn: number, parts: number, share: number, long: number, aa: number) => {
  const f = fract(turn * parts)
  return clamp((min(f, share - f) * long) / aa + 0.5, 0, 1)
}

// x: cyan light. y: amber light. z: white heat. Everything that never moves, drawn once.
const plate = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const v = p.uv.y
  const x = (p.uv.x - MIDDLE) * wide
  const aa = 1.25 / size.y
  let cy = 0
  let am = 0
  let wh = 0

  // The ground: a faint grid of dots.
  const cellX = fract(x / 0.045) - 0.5
  const cellY = fract(v / 0.045) - 0.5
  cy = cy + 0.075 * smoothstep(0.0017, 0.0007, sqrt(cellX * cellX + cellY * cellY) * 0.045)

  // Behind the chat: one very large ring, with a ring of ticks outside it.
  const bigY = v - 0.52
  const bigR = sqrt(x * x + bigY * bigY)
  cy = cy + 0.34 * thin(bigR - 0.372, 0.0005, aa)
  cy = cy + 0.3 * thin((abs(fract((atan(bigY, x) / TAU) * 180 + 0.5) - 0.5) * TAU * bigR) / 180, 0.0004, aa) * (bigR > 0.383 && bigR < 0.392 ? 1 : 0)

  // The dial: its rim, its ring of ticks with every sixth one longer, an inner ring, the core,
  // marks at the four points, and four short arcs between them.
  if (x < -0.37 && v > 0.6) {
    const dx = x - DIAL_X
    const dy = v - DIAL_Y
    const r = sqrt(dx * dx + dy * dy)
    const turn = atan(dy, dx) / TAU
    const round = TAU * r
    cy = cy + line(r - 0.119, 0.0005, aa) + 0.8 * line(r - 0.0475, 0.0005, aa)
    const tick = turn * 72
    const nth = floor(tick + 0.5)
    const isLong = nth - 6 * floor(nth / 6) < 0.5 ? 1 : 0
    cy = cy + line((abs(fract(tick + 0.5) - 0.5) * round) / 72, 0.0004, aa) * (r > 0.106 - 0.006 * isLong && r < 0.114 ? 0.6 + 0.4 * isLong : 0)
    wh = wh + smoothstep(0.0075, 0.0035, r)
    cy = cy + 0.9 * exp(-r / 0.014)
    const reach = max(abs(dx), abs(dy))
    cy = cy + 0.8 * line(min(abs(dx), abs(dy)), 0.0005, aa) * (reach > 0.123 && reach < 0.134 ? 1 : 0)
    cy = cy + 0.7 * line(r - 0.128, 0.0009, aa) * runs(turn - 0.1075, 4, 0.14, round / 4, aa)
  }

  // The frames of the bar chart and the waveform, with heavier corners, three lamps, and the
  // line a slider runs on.
  if (x < -0.37 && v > 0.15 && v < 0.61) {
    const px = x - DIAL_X
    const chart = max(abs(px) - 0.123, abs(v - 0.535) - 0.062)
    const chartCorner = abs(px) > 0.109 && abs(v - 0.535) > 0.048 ? 1 : 0
    cy = cy + (0.5 + 0.5 * chartCorner) * line(chart, 0.0004 + 0.0008 * chartCorner, aa)
    cy = cy + (chart < -0.004 ? 0.1 : 0) * thin(abs(fract((v - 0.481) / 0.03 + 0.5) - 0.5) * 0.03, 0.0003, aa)
    const scope = max(abs(px) - 0.123, abs(v - 0.395) - 0.042)
    const scopeCorner = abs(px) > 0.109 && abs(v - 0.395) > 0.028 ? 1 : 0
    cy = cy + (0.5 + 0.5 * scopeCorner) * line(scope, 0.0004 + 0.0008 * scopeCorner, aa)
    cy = cy + (scope < -0.003 ? 0.14 : 0) * thin(v - 0.395, 0.0003, aa)
    for (const k of range(3)) {
      const ox = x + 0.638 - 0.034 * k
      const off = sqrt(ox * ox + (v - 0.19) * (v - 0.19))
      cy = cy + 0.8 * line(off - 0.0105, 0.0006, aa) + (k === 0 ? smoothstep(0.0065, 0.005, off) * 0.6 : 0)
    }
    cy = cy + 0.6 * thin(v - 0.19, 0.0004, aa) * (x > -0.545 && x < -0.412 ? 1 : 0)
  }

  // The globe's rim and a faint body, and two tilted orbits whose far halves hide behind it.
  if (x > 0.37 && v > 0.6) {
    const dx = x - GLOBE_X
    const dy = v - GLOBE_Y
    const far = sqrt(dx * dx + dy * dy)
    cy = cy + line(far - GLOBE, 0.0007, aa) + 0.1 * clamp((GLOBE - far) / aa + 0.5, 0, 1) * (1.1 - (far * far) / (GLOBE * GLOBE))
    for (const k of range(2)) {
      const leanX = k === 0 ? 0.9359 : 0.8678
      const leanY = k === 0 ? 0.3523 : -0.4969
      const a = GLOBE * (k === 0 ? 1.32 : 1.2)
      const b = GLOBE * (k === 0 ? 0.34 : 0.22)
      const ex = dx * leanX + dy * leanY
      const ey = dy * leanX - dx * leanY
      const f = (ex * ex) / (a * a) + (ey * ey) / (b * b) - 1
      const steep = 2 * sqrt((ex * ex) / (a * a * a * a) + (ey * ey) / (b * b * b * b)) + 0.0001
      cy = cy + 0.8 * (ey > 0 && far < GLOBE ? 0.12 : 1) * line(f / steep, 0.0004, aa)
    }
  }

  // Nineteen hexagon cells, each with its own outline, and a mark in the middle one.
  if (x > 0.37 && v > 0.36 && v < 0.6) {
    const hx = (x - CELLS_X) / CELL
    const hy = (v - CELLS_Y) / CELL
    const ax = hx - floor(hx) - 0.5
    const ay = hy - 1.7320508 * floor(hy / 1.7320508) - 0.8660254
    const bx = hx - 0.5 - floor(hx - 0.5) - 0.5
    const by = hy - 0.8660254 - 1.7320508 * floor((hy - 0.8660254) / 1.7320508) - 0.8660254
    const isFirst = ax * ax + ay * ay < bx * bx + by * by
    const gx = isFirst ? ax : bx
    const gy = isFirst ? ay : by
    const cx = hx - gx
    const cyy = hy - gy
    const inset = (0.5 - max(abs(gx), abs(gx) * 0.5 + abs(gy) * 0.8660254)) * CELL - 0.0024
    if (cx * cx + cyy * cyy < 4.4) {
      const middle = sqrt(gx * gx + gy * gy) * CELL
      cy = cy + 0.75 * line(inset, 0.0005, aa) + clamp(inset / aa, 0, 1) * 0.035
      cy = cy + (cx * cx + cyy * cyy < 0.2 ? thin(middle - 0.007, 0.0006, aa) + smoothstep(0.003, 0.0015, middle) : 0)
    }
  }

  // The gauge: its track, its ticks, the unlit parts of its arc, and its hub.
  if (x > 0.37 && v > 0.115 && v < 0.34) {
    const dx = x - GAUGE_X
    const dy = v - GAUGE_Y
    const r = sqrt(dx * dx + dy * dy)
    const raw = atan(dy, dx) / TAU
    const along = (0.625 - (raw < -0.25 ? raw + 1 : raw)) / 0.75
    const on = along > 0 && along < 1 ? 1 : 0
    const round = 0.75 * TAU * r
    cy = cy + on * 0.8 * line(r - 0.081, 0.0005, aa)
    const tick = along * 30
    const nth = floor(tick + 0.5)
    const isMajor = nth - 5 * floor(nth / 5) < 0.5 ? 1 : 0
    cy = cy + on * line((abs(fract(tick + 0.5) - 0.5) * round) / 30, 0.0004, aa) * (r > 0.068 - 0.005 * isMajor && r < 0.077 ? 0.55 + 0.45 * isMajor : 0)
    const part = on * thin(r - 0.055, 0.0048, aa) * runs(along, 36, 0.7, round / 36, aa)
    cy = cy + (along > 0.78 ? 0 : 0.13) * part
    am = am + (along > 0.78 ? 0.16 : 0) * part
    cy = cy + line(r - 0.009, 0.0007, aa) + smoothstep(0.004, 0.002, r)
  }

  // Along the foot: the line the spectrum stands on, and the timeline with its ticks.
  if (v < 0.125) {
    const inX = x > -0.662 && x < 0.668 ? 1 : 0
    const tick = (x + 0.67) / 0.019
    const count = floor(tick + 0.5)
    const isMajor = count - 5 * floor(count / 5) < 0.5 ? 1 : 0
    cy = cy + inX * (0.5 * thin(v - 0.019, 0.0004, aa) + 0.6 * line(v - 0.098, 0.0004, aa))
    cy = cy + inX * 0.5 * thin(abs(fract(tick + 0.5) - 0.5) * 0.019, 0.0004, aa) * (v > 0.098 && v < 0.103 + 0.004 * isMajor ? 1 : 0)
  }

  // Short leads from one instrument to the next, and brackets at the corners of what shows.
  cy = cy + 0.5 * thin(x - DIAL_X, 0.0004, aa) * (v > 0.6 && v < 0.628 ? 1 : 0)
  cy = cy + 0.5 * thin(x - GLOBE_X, 0.0004, aa) * ((v > 0.584 && v < 0.625 ? 1 : 0) + (v > 0.312 && v < 0.37 ? 1 : 0))
  const sideOff = min(abs(x - (0.172 - MIDDLE) * wide), abs(x - (0.992 - MIDDLE) * wide))
  const endOff = min(abs(v - 0.012), abs(v - 0.988))
  cy = cy + 0.8 * line(min(sideOff, endOff), 0.001, aa) * (max(sideOff, endOff) < 0.03 ? 1 : 0)
  return vec4(cy, am, wh, 1)
})

// x, y, and z as above, for everything that moves. w: how near a pointer is.
const live = buffer({ scale: LIVE, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const v = p.uv.y
  const x = (p.uv.x - MIDDLE) * wide
  const aa = 1.25 / (size.y * LIVE)
  let cy = 0
  let am = 0
  let wh = 0

  // Pointers: a reticle on each, a dashed line to the nearest instrument, and a lock-on where
  // one is pressed. `spin` goes from 0 to 1 after a press, `kick` is its first jolt.
  let spin = 0
  let kick = 0
  let near = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.2, 0, 1) * (1 - clamp(finger.gone / 0.6, 0, 1))
    const fx = (finger.at.x / size.x - MIDDLE) * wide
    const fy = finger.at.y / size.y
    const dx = x - fx
    const dy = v - fy
    const far = sqrt(dx * dx + dy * dy)
    const fade = finger.down * exp(-finger.age * 1.7)
    near = near + here * exp(-(far * far) / 0.03)
    spin = max(spin, finger.down - fade)
    kick = max(kick, fade)
    // A ring, four arcs on the diagonals, four marks, and a dot.
    const cross = min(abs(dx), abs(dy))
    let mark = thin(far - 0.021, 0.0007, aa) + smoothstep(0.0042, 0.002, far)
    mark = mark + thin(far - 0.0295, 0.0011, aa) * (abs(abs(dx) - abs(dy)) < far * 0.45 ? 1 : 0)
    mark = mark + thin(cross, 0.0006, aa) * (far > 0.037 && far < 0.052 ? 1 : 0)
    // The nearest instrument.
    const toDial = (fx - DIAL_X) * (fx - DIAL_X) + (fy - DIAL_Y) * (fy - DIAL_Y)
    const toGlobe = (fx - GLOBE_X) * (fx - GLOBE_X) + (fy - GLOBE_Y) * (fy - GLOBE_Y)
    const toCells = (fx - CELLS_X) * (fx - CELLS_X) + (fy - CELLS_Y) * (fy - CELLS_Y)
    const toGauge = (fx - GAUGE_X) * (fx - GAUGE_X) + (fy - GAUGE_Y) * (fy - GAUGE_Y)
    const isDial = toDial < min(toGlobe, min(toCells, toGauge))
    const bx = (isDial ? DIAL_X : GLOBE_X) - fx
    const by = (isDial ? DIAL_Y : toGlobe < min(toCells, toGauge) ? GLOBE_Y : toCells < toGauge ? CELLS_Y : GAUGE_Y) - fy
    const long = sqrt(bx * bx + by * by) + 0.0001
    const along = clamp((dx * bx + dy * by) / long, 0, long)
    const ox = dx - (bx / long) * along
    const oy = dy - (by / long) * along
    const dash = fract(along / 0.014 - time * 1.4) < 0.55 ? 1 : 0
    mark = mark + 0.55 * thin(sqrt(ox * ox + oy * oy), 0.0005, aa) * dash * (along > 0.056 && along < long - 0.02 ? 1 : 0)
    cy = cy + here * (1 - finger.down) * mark
    // The lock-on: a ring that closes on the spot, four marks, and a ring that spreads.
    const closing = 0.021 + 0.15 * fade * fade * fade * fade
    am = am + min(fade * 1.6, 1) * (thin(far - closing, 0.0013, aa) + thin(cross, 0.0008, aa) * (far > closing + 0.008 && far < closing + 0.024 ? 1 : 0) + smoothstep(0.0045, 0.002, far))
    const wave = far - finger.age * 0.5
    cy = cy + fade * 1.2 * exp(-(wave * wave) / 0.00006)
  }

  // Readout: rows of small blocks standing in for letters, each row a different length,
  // changing now and then. One by each instrument that has some.
  const isLeft = x < 0
  const isHigh = v > 0.6
  const textLeft = isLeft ? (isHigh ? -0.66 : -0.655) : isHigh ? 0.412 : GAUGE_X - 0.029
  const textTop = isHigh ? 0.948 : isLeft ? 0.328 : GAUGE_Y - 0.04
  const cols = isLeft ? (isHigh ? 13 : 38) : isHigh ? 12 : 9
  const rows = isLeft && v < 0.6 ? 8 : 2
  const seed = isLeft ? (isHigh ? 3 : 21) : isHigh ? 31 : 55
  const col = (x - textLeft) / 0.0064
  const row = (textTop - v) / 0.0125
  const turnOf = floor(time * 0.35 + floor(row) * 0.37)
  const isText = col > 0 && floor(col) < cols * (0.35 + 0.65 * hash(floor(row) + seed, turnOf + 1)) && row > 0 && floor(row) < rows && fract(col) > 0.14 && fract(col) < 0.86 && fract(row) > 0.3 && fract(row) < 0.7 && hash(floor(col) + seed * 3, floor(row) * 13 + turnOf) > 0.28
  cy = cy + (isText ? 0.55 : 0)
  // Two amber tags that blink.
  am = am + (abs(abs(x - 0.096) - 0.536) < 0.022 && abs(v - 0.9395) < 0.0026 && fract(time * 0.5 + (isLeft ? 0 : 0.4)) < 0.65 ? 0.8 : 0)

  // Behind the chat: five long arcs going round the large ring.
  if (abs(x) < 0.43) {
    const dy = v - 0.52
    const r = sqrt(x * x + dy * dy)
    cy = cy + 0.3 * thin(r - 0.352, 0.0018, aa) * runs(atan(dy, x) / TAU - time * 0.007 - spin, 5, 0.62, (TAU * r) / 5, aa)
  }

  // The dial's turning rings, the radar arm with its fading trail, and the three contacts.
  if (x < -0.37 && v > 0.61) {
    const dx = x - DIAL_X
    const dy = v - DIAL_Y
    const r = sqrt(dx * dx + dy * dy)
    const turn = atan(dy, dx) / TAU
    const round = TAU * r
    cy = cy + 0.9 * thin(r - 0.093, 0.0022, aa) * runs(turn - time * 0.027 - spin, 3, 0.7, round / 3, aa)
    cy = cy + 0.75 * thin(r - 0.08, 0.0006, aa) * runs(turn + time * 0.019 + spin, 40, 0.5, round / 40, aa)
    // Twelve blocks that come and go; the one on watch is amber.
    const around = turn - time * 0.006 - spin
    const block = floor(around * 12)
    const lit = hash(block + 2, floor(time * 1.3) + 5) > 0.45 ? 1 : 0.2
    const onWatch = abs(block - 12 * floor(block / 12) - floor(fract(time * 0.06) * 12)) < 0.5 ? 1 : 0
    const blocks = thin(r - 0.0645, 0.0042, aa) * runs(around, 12, 0.82, round / 12, aa)
    cy = cy + 0.8 * blocks * lit * (1 - onWatch)
    am = am + blocks * onWatch * 1.1
    cy = cy + thin(r - 0.039, 0.0014, aa) * runs(turn + time * 0.1 + spin, 2, 0.28, round / 2, aa)
    cy = cy + 0.8 * thin(r - 0.019, 0.0007, aa) * runs(turn - time * 0.07 - spin, 3, 0.62, round / 3, aa)
    const arm = time * 0.085 + spin
    const behind = fract(arm - turn)
    cy = cy + (r > 0.021 && r < 0.0915 ? 0.22 * exp(-behind * 7) + 0.9 * thin(min(behind, 1 - behind) * round, 0.0005, aa) : 0)
    for (const k of range(3)) {
      const one = CONTACTS.at(k)
      const ox = dx - one.x
      const oy = dy - one.y
      const glow = smoothstep(0.013, 0.002, sqrt(ox * ox + oy * oy))
      am = am + exp(-fract(arm - one.z) * 4.5) * glow * glow * 1.5
    }
  }

  // The bars of the chart, the waveform, the middle lamp, and the slider's knob.
  if (x < -0.37 && v > 0.15 && v < 0.6) {
    const px = x - DIAL_X
    const bar = ((px + 0.113) / 0.226) * 16
    const nth = floor(bar)
    const level = 0.5 + 0.5 * sin(time * (0.5 + 1.2 * hash(nth, 4)) + nth * 1.7)
    const tall = min(0.008 + 0.1 * level * (0.45 + 0.55 * hash(nth + 7, 2)) + 0.03 * kick, 0.108)
    const up = v - 0.481
    const inBar = bar > 0 && bar < 16 && fract(bar) > 0.2 && fract(bar) < 0.8 && up > 0 && up < tall ? 1 : 0
    const cap = tall - up < 0.003 ? 1 : 0
    const hot = tall > 0.084 ? 1 : 0
    cy = cy + inBar * (0.3 + 0.7 * cap) * (1 - hot)
    am = am + inBar * (0.4 + 0.7 * cap) * hot
    if (abs(px) < 0.12 && abs(v - 0.395) < 0.039) {
      const wave = (at: number) => (0.024 + 0.012 * kick) * sin(at * 95 + time * 2.6) * sin(at * 11 - time * 0.6) + 0.007 * sin(at * 260 - time * 6)
      const now = wave(x)
      const slope = (wave(x + 0.0008) - now) / 0.0008
      cy = cy + thin((v - 0.395 - now) / sqrt(1 + slope * slope), 0.0008, aa)
    }
    const lampX = x + 0.604
    am = am + (fract(time * 0.8) < 0.55 ? smoothstep(0.0065, 0.005, sqrt(lampX * lampX + (v - 0.19) * (v - 0.19))) : 0)
    cy = cy + smoothstep(0.0012, 0.0002, max(abs(x + 0.535 - 0.1 * (0.5 + 0.5 * sin(time * 0.3))) - 0.0028, abs(v - 0.19) - 0.008))
  }

  // The globe's lines, near side and far side, a place on the ground marked in amber while
  // it faces us, and a satellite on each orbit.
  if (x > 0.37 && v > 0.6) {
    const dx = x - GLOBE_X
    const dy = v - GLOBE_Y
    const gx = dx / GLOBE
    const gy = dy / GLOBE
    const g2 = gx * gx + gy * gy
    const going = (time * 0.02 + spin) * TAU
    if (g2 < 1) {
      const gz = sqrt(1 - g2)
      for (const k of range(2)) {
        const z = k === 0 ? gz : -gz
        const yy = gy * 0.921 - z * 0.389
        const zz = gy * 0.389 + z * 0.921
        const flat = sqrt(gx * gx + zz * zz)
        const meridian = ((abs(fract(((atan(gx, zz) + going) / TAU) * 16 + 0.5) - 0.5) / 16) * TAU * flat) * GLOBE
        const parallel = abs(fract(atan(yy, flat) / 0.3927 + 0.5) - 0.5) * 0.3927 * GLOBE
        cy = cy + (k === 0 ? 0.3 + 0.7 * gz : 0.2) * thin(min(meridian, parallel), 0.0005, aa)
      }
    }
    const mLon = 1.1 - going
    const mz = 0.921 * cos(mLon)
    const ox = dx - GLOBE * 0.921 * sin(mLon)
    const oy = dy - GLOBE * (0.359 + mz * 0.389)
    const off = sqrt(ox * ox + oy * oy)
    const pulse = fract(time * 0.7)
    am = am + smoothstep(0, 0.15, mz * 0.921 - 0.152) * (smoothstep(0.004, 0.002, off) + (1 - pulse) * thin(off - 0.004 - 0.016 * pulse, 0.0006, aa))
    for (const k of range(2)) {
      const leanX = k === 0 ? 0.9359 : 0.8678
      const leanY = k === 0 ? 0.3523 : -0.4969
      const round = time * (k === 0 ? 0.45 : -0.3) + k * 2.1 + spin * TAU
      const sx = GLOBE * (k === 0 ? 1.32 : 1.2) * cos(round)
      const sy = GLOBE * (k === 0 ? 0.34 : 0.22) * sin(round)
      const ex = dx * leanX + dy * leanY - sx
      const ey = dy * leanX - dx * leanY - sy
      wh = wh + (sy > 0 && sx * sx + sy * sy < GLOBE * GLOBE ? 0.1 : 1) * smoothstep(0.0042, 0.0018, sqrt(ex * ex + ey * ey))
    }
  }

  // The cells lighting one after another, and the broken ring that goes round them.
  if (x > 0.37 && v > 0.36 && v < 0.6) {
    const hx = (x - CELLS_X) / CELL
    const hy = (v - CELLS_Y) / CELL
    const ax = hx - floor(hx) - 0.5
    const ay = hy - 1.7320508 * floor(hy / 1.7320508) - 0.8660254
    const bx = hx - 0.5 - floor(hx - 0.5) - 0.5
    const by = hy - 0.8660254 - 1.7320508 * floor((hy - 0.8660254) / 1.7320508) - 0.8660254
    const isFirst = ax * ax + ay * ay < bx * bx + by * by
    const gx = isFirst ? ax : bx
    const gy = isFirst ? ay : by
    const cx = hx - gx
    const cyy = hy - gy
    if (cx * cx + cyy * cyy < 4.4) {
      const own = hash(cx * 3 + 40, cyy * 5 + 17)
      const phase = fract(time * 0.22 + own * 3 + kick)
      const flash = smoothstep(0, 0.04, phase) * exp(-phase * 5) * clamp(((0.5 - max(abs(gx), abs(gx) * 0.5 + abs(gy) * 0.8660254)) * CELL - 0.0024) / aa, 0, 1)
      cy = cy + (own > 0.84 ? 0 : 0.7) * flash
      am = am + (own > 0.84 ? 0.9 : 0) * flash
    }
    const dx = x - CELLS_X
    const dy = v - CELLS_Y
    const r = sqrt(dx * dx + dy * dy)
    cy = cy + 0.7 * thin(r - 0.103, 0.0007, aa) * runs(atan(dy, dx) / TAU + time * 0.012 + spin, 6, 0.7, (TAU * r) / 6, aa)
  }

  // The gauge: the lit part of its arc, and its needle.
  if (x > 0.37 && v > 0.115 && v < 0.34) {
    const dx = x - GAUGE_X
    const dy = v - GAUGE_Y
    const r = sqrt(dx * dx + dy * dy)
    const raw = atan(dy, dx) / TAU
    const along = (0.625 - (raw < -0.25 ? raw + 1 : raw)) / 0.75
    const level = clamp(0.5 + 0.2 * sin(time * 0.45) + 0.08 * sin(time * 1.9) + 0.4 * kick, 0.05, 0.97)
    const part = along > 0 && along < level ? 0.87 * thin(r - 0.055, 0.0048, aa) * runs(along, 36, 0.7, (0.75 * TAU * r) / 36, aa) : 0
    cy = cy + (along > 0.78 ? 0 : part)
    am = am + (along > 0.78 ? part : 0)
    const way = (0.625 - level * 0.75) * TAU
    const nx = dx * cos(way) + dy * sin(way)
    wh = wh + (nx > 0.013 && nx < 0.046 ? 0.8 * thin(dy * cos(way) - dx * sin(way), 0.0007, aa) : 0)
  }

  // Along the foot: the spectrum, and three markers going along the timeline.
  if (v < 0.125) {
    const bar = (x + 0.67) / 0.0074
    const nth = floor(bar)
    const swell = 0.5 + 0.5 * sin(nth * 0.31 + time * 1.9) * sin(nth * 0.083 - time * 0.9)
    const tall = 0.004 + 0.05 * swell * swell * (0.55 + 0.45 * hash(nth, floor(time * 9))) + 0.03 * kick
    const up = v - 0.022
    const inBar = x > -0.662 && x < 0.668 && fract(bar) > 0.22 && fract(bar) < 0.78 && up > 0 && up < tall ? 1 : 0
    cy = cy + inBar * (0.28 + 0.6 * (tall - up < 0.0028 ? 1 : 0))
    for (const k of range(3)) {
      const at = -0.662 + fract(time * (0.013 + 0.006 * k) + 0.37 * k + 0.1) * 1.33
      const rise = v - 0.108
      const mark = (rise > 0 && rise < 0.011 && abs(x - at) < rise * 0.55 ? 1 : 0) + (v > 0.022 && v < 0.108 ? 0.35 * thin(x - at, 0.0004, aa) : 0)
      cy = cy + (k === 2 ? 0 : 0.9 * mark)
      am = am + (k === 2 ? mark : 0)
    }
  }
  return vec4(cy, am, wh, min(near, 1))
})

// The bloom of the moving parts: their light gathered into a small buffer, and that gathered
// again more widely, so every line has a near glow and a far one.
const soft = buffer({ scale: 0.25, float: 16, filter: 'linear' }, p => {
  const ox = 1 / (size.x * LIVE)
  const oy = 1 / (size.y * LIVE)
  const a = live.sample(vec2(p.uv.x - ox, p.uv.y - oy))
  const b = live.sample(vec2(p.uv.x + ox, p.uv.y - oy))
  const c = live.sample(vec2(p.uv.x - ox, p.uv.y + oy))
  const d = live.sample(vec2(p.uv.x + ox, p.uv.y + oy))
  return vec4((a.x + b.x + c.x + d.x) / 4, (a.y + b.y + c.y + d.y) / 4, (a.z + b.z + c.z + d.z) / 4, 1)
})
const haze = buffer({ scale: 0.125, float: 16, filter: 'linear' }, p => {
  const ox = 6 / size.x
  const oy = 6 / size.y
  const a = soft.sample(vec2(p.uv.x - ox, p.uv.y - oy))
  const b = soft.sample(vec2(p.uv.x + ox, p.uv.y - oy))
  const c = soft.sample(vec2(p.uv.x - ox, p.uv.y + oy))
  const d = soft.sample(vec2(p.uv.x + ox, p.uv.y + oy))
  return vec4((a.x + b.x + c.x + d.x) / 4, (a.y + b.y + c.y + d.y) / 4, (a.z + b.z + c.z + d.z) / 4, 1)
})

const display = picture(p => {
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const still = plate.sample(vec2(u, v))
  const moving = live.sample(vec2(u, v))
  const near = soft.sample(vec2(u, v))
  const far = haze.sample(vec2(u, v))
  // Scan lines, a flicker now and then, and more light near a pointer.
  const scan = (0.86 + 0.14 * sin(p.point.y * 2.2)) * (sin(time * 31) * sin(time * 17.3) > 0.93 ? 0.88 : 1)
  const glow = (still.x + moving.x + 0.85 * near.x + 1.15 * far.x) * scan * (1 + 0.8 * moving.w)
  const warm = (still.y + moving.y + 0.85 * near.y + 1.15 * far.y) * scan
  const white = still.z + moving.z + 0.6 * near.z
  let r = 0.01 + 0.22 * glow + warm + 0.9 * white
  let g = 0.022 + 0.82 * glow + 0.62 * warm + 0.95 * white
  let b = 0.042 + glow + 0.2 * warm + white

  const calm = 1 - 0.6 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.6 * (ex * ex + ey * ey))
  const grain = (fract(sin(p.point.x * 12.9898 + p.point.y * 78.233 + floor(time * 12)) * 43758.5) - 0.5) * 0.012
  r = 1 - exp(-r * 1.5)
  g = 1 - exp(-g * 1.5)
  b = 1 - exp(-b * 1.5)
  return vec4(clamp(r * frame + grain, 0, 1), clamp(g * frame + grain, 0, 1), clamp(b * frame + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [plate, live, soft, haze, display] })
