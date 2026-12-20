// Sky Clock Live. A valley whose sky keeps this computer's time. The sun comes up behind the hills
// at six, crosses the window and goes down at seven in the evening, and the moon takes the night
// shift; the sky goes from rose at dawn to blue, to orange and violet at dusk, to a dark full of
// twinkling stars. Clouds drift across and take the color of the hour, a cabin on the near hill
// lights its windows when evening comes and keeps a thread of smoke going, and fireflies come out
// over the grass after dark. A pointer thins the clouds around it and brightens the stars, and a
// press sends a ring of light across the sky.
// The time arrives as `values`: where the hour stands on a 24-hour dial, set by the mod once a
// minute. A small buffer and a picture: "clouds" works out the cloud cover and what the pointers
// do at half size, which is read smoothly, and the picture draws the rest.
import { PI, abs, atan, buffer, clamp, exp, floor, fract, max, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, values, vec2, vec4 } from 'claude-code/shader'

const clock = values({ dayX: [-1, 1], dayY: [-1, 1] })

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// Soft noise: a number for every whole point, eased between them.
const noise = (x: number, y: number) => {
  const ix = floor(x)
  const iy = floor(y)
  const fx = x - ix
  const fy = y - iy
  const ex = fx * fx * (3 - 2 * fx)
  const ey = fy * fy * (3 - 2 * fy)
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), ex), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), ex), ey)
}

// Where the far hills stand, as a share of the window's height, and where the cabin is across it.
const HORIZON = 0.3
const CABIN_AT = 0.845

// Cloud cover (x), how near a pointer is (y), and the ring a press sends out (z).
const clouds = buffer({ scale: 0.5, float: 16, filter: 'linear' }, p => {
  const x = (p.uv.x * size.x) / size.y
  const y = p.uv.y
  let near = 0
  let ring = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 1.2, 0, 1))
    const dx = x - finger.at.x / size.y
    const dy = y - finger.at.y / size.y
    const d2 = dx * dx + dy * dy
    near = max(near, here * exp(-d2 / 0.03))
    const d = sqrt(d2) - finger.age * 0.6
    ring = max(ring, finger.down * exp(-finger.age * 1.2) * exp(-(d * d) / 0.003))
  }
  // Three sizes of noise, wider than they are tall, each drifting at its own pace.
  const drift = time * 0.014
  const puff = 0.55 * noise(x * 2.2 + drift, y * 5.5) + 0.3 * noise(x * 4.7 + drift * 1.7 + 11, y * 11 + 5) + 0.15 * noise(x * 10.3 + drift * 2.6 + 3, y * 23 + 9)
  const cover = smoothstep(0.5, 0.72, puff) * smoothstep(0.3, 0.52, y) * (1 - 0.9 * near)
  return vec4(cover, near, ring, 1)
})

const valley = picture(p => {
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = p.point.x / size.y
  const wide = size.x / size.y
  const felt = clouds.sample(vec2(u, v))
  const cover = felt.x
  const near = felt.y
  const ring = felt.z

  // The hour, and from it how high the sun stands: 1 at midday, 0 on the horizon, below 0 at night.
  const hour = fract(atan(clock.dayX, clock.dayY) / (2 * PI) + 1) * 24
  const sunWay = (hour - 6) / 13
  const high = sin(PI * sunWay)
  const daylight = smoothstep(-0.08, 0.32, high)
  const dusk = exp(-high * high * 16)
  const night = 1 - smoothstep(-0.32, 0, high)
  const sunX = (0.08 + 0.84 * sunWay) * wide
  const sunY = HORIZON + 0.02 + high * 0.6
  // The moon rises as the sun sets and is down again by six.
  const moonWay = (fract((hour - 19) / 24 + 1) * 24) / 11
  const moonX = (0.08 + 0.84 * moonWay) * wide
  const moonY = moonWay < 1.15 ? HORIZON + 0.02 + sin(PI * moonWay) * 0.55 : -1

  // The sky: dark blue at night, blue by day, lighter toward the horizon, with a band of orange
  // low down and violet above it while the sun is near the horizon, strongest on the sun's side.
  const up = clamp((v - HORIZON) / (1 - HORIZON), 0, 1)
  const top = up * (2 - up)
  const low = (1 - up) * (1 - up)
  const side = 0.4 + 0.6 * exp(-((x - sunX) * (x - sunX)) / 0.5)
  let r = mix(mix(0.06, 0.02, top), mix(0.62, 0.16, top), daylight) * (1 - 0.1 * dusk) + dusk * (0.74 * low * side + 0.15 * up)
  let g = mix(mix(0.1, 0.035, top), mix(0.82, 0.42, top), daylight) * (1 - 0.3 * dusk) + dusk * (0.42 * low * side + 0.06 * up)
  let b = mix(mix(0.24, 0.1, top), mix(0.96, 0.82, top), daylight) * (1 - 0.25 * dusk) + dusk * (0.24 * low * side + 0.22 * up)

  // Stars, one to a patch of sky at most, each twinkling at its own pace. Out at night only.
  const patchX = floor(x / 0.022)
  const patchY = floor(v / 0.022)
  const pick = hash(patchX + 7, patchY + 13)
  const ox = x - (patchX + 0.2 + 0.6 * fract(pick * 17.3)) * 0.022
  const oy = v - (patchY + 0.2 + 0.6 * fract(pick * 91.1)) * 0.022
  const twinkle = 0.6 + 0.4 * sin(time * (1 + 3 * fract(pick * 53)) + pick * 40)
  const star = pick > 0.9 ? exp(-(ox * ox + oy * oy) / (0.0000016 + 0.000003 * fract(pick * 7))) * twinkle * night * (1 - cover) * (0.6 + 0.9 * near) : 0
  r = r + star * 0.95
  g = g + star * 0.95
  b = b + star

  // The sun: a disc that reddens as it sinks, with a wide glow.
  const sx = x - sunX
  const sy = v - sunY
  const sun2 = sx * sx + sy * sy
  const glow = (exp(-sun2 * 30) * 0.5 + exp(-sun2 * 3) * 0.2) * (daylight * 0.6 + dusk)
  const disc = smoothstep(0.052, 0.046, sqrt(sun2))
  r = mix(r + glow, 1, disc)
  g = mix(g + glow * (0.85 - 0.3 * dusk), 0.94 - 0.32 * dusk, disc)
  b = mix(b + glow * (0.6 - 0.4 * dusk), 0.72 - 0.5 * dusk, disc)

  // The moon: pale, with two gray seas, and a soft ring of light around it.
  const mx = x - moonX
  const my = v - moonY
  const moon2 = mx * mx + my * my
  const seas = 1 - 0.16 * smoothstep(0.014, 0.008, sqrt((mx + 0.01) * (mx + 0.01) + (my - 0.008) * (my - 0.008))) - 0.12 * smoothstep(0.01, 0.005, sqrt((mx - 0.012) * (mx - 0.012) + (my + 0.01) * (my + 0.01)))
  const face = smoothstep(0.036, 0.031, sqrt(moon2)) * (0.3 + 0.7 * night)
  const ringOfLight = exp(-moon2 * 70) * 0.22 * night
  r = mix(r + ringOfLight * 0.8, 0.93 * seas, face)
  g = mix(g + ringOfLight * 0.85, 0.94 * seas, face)
  b = mix(b + ringOfLight, 0.88 * seas, face)

  // Clouds, in the color of the hour: white by day, peach at dusk, slate at night, brighter where
  // the sun or the moon is behind them.
  const lit = glow * 0.5 + ringOfLight
  const veil = cover * 0.9
  r = mix(r, mix(0.13, 0.97, daylight) + 0.3 * dusk - 0.16 * cover * daylight + lit, veil)
  g = mix(g, mix(0.16, 0.98, daylight) + 0.1 * dusk * (1 - daylight) - 0.06 * dusk * daylight - 0.14 * cover * daylight + lit * 0.9, veil)
  b = mix(b, mix(0.26, 1, daylight) + 0.1 * dusk * (1 - daylight) - 0.14 * dusk * daylight - 0.1 * cover * daylight + lit * 0.8, veil)

  // Three rows of hills, each darker and greener than the one behind, with pines on the nearer two.
  const far = HORIZON + 0.085 + 0.045 * sin(x * 3.1 + 0.3) + 0.022 * sin(x * 7.3 + 2) + 0.008 * sin(x * 17 + 1)
  const pineAt = x * 46
  const pine = floor(pineAt)
  const middle = HORIZON + 0.02 + 0.04 * sin(x * 2.3 + 4) + 0.018 * sin(x * 5.9 + 1) + (hash(pine, 9) > 0.25 ? (0.012 + 0.03 * hash(pine, 5)) * (1 - abs(fract(pineAt) - 0.5) * 2) : 0)
  const firAt = x * 17
  const fir = floor(firAt)
  const hill = 0.2 + 0.045 * sin(x * 1.7 + 1.2) + 0.02 * sin(x * 4.3 + 0.5)
  const front = hill + (hash(fir, 8) > 0.45 ? (0.035 + 0.05 * hash(fir, 3)) * max(1 - abs(fract(firAt) - 0.5) * 3.4, 0) : 0)
  if (v < far) {
    r = mix(0.06, 0.42, daylight) + 0.12 * dusk
    g = mix(0.095, 0.58, daylight) + 0.02 * dusk
    b = mix(0.2, 0.72, daylight) + 0.02 * dusk
  }
  if (v < middle) {
    r = mix(0.03, 0.2, daylight) + 0.05 * dusk
    g = mix(0.055, 0.42, daylight) - 0.02 * dusk
    b = mix(0.105, 0.3, daylight) + 0.01 * dusk
  }
  if (v < front) {
    const grass = v < hill ? 0.05 * smoothstep(hill - 0.07, hill, v) : 0
    r = mix(0.014, 0.11 + grass, daylight) + 0.025 * dusk
    g = mix(0.03, 0.3 + grass * 1.6, daylight) - 0.01 * dusk
    b = mix(0.05, 0.14 + grass * 0.5, daylight) + 0.01 * dusk
  }

  // The cabin on the near hill: walls, a roof, a chimney, a door, and two windows that are lit
  // from the evening on.
  const cabinX = CABIN_AT * wide
  const foot = 0.196 + 0.045 * sin(cabinX * 1.7 + 1.2) + 0.02 * sin(cabinX * 4.3 + 0.5)
  const cx = x - cabinX
  const cy = v - foot
  const evening = 1 - smoothstep(0.2, 0.55, daylight)
  if (abs(cx) < 0.06 && cy > 0 && cy < 0.09) {
    const isWall = abs(cx) < 0.034 && cy < 0.042
    const isRoof = cy >= 0.042 && cy < 0.072 && abs(cx) < 0.044 * (1 - (cy - 0.042) / 0.03)
    const isStack = cx > 0.014 && cx < 0.024 && cy >= 0.05 && cy < 0.082
    const isDoor = abs(cx) < 0.006 && cy < 0.026
    const isPane = abs(abs(cx) - 0.02) < 0.007 && cy > 0.014 && cy < 0.03
    if (isStack) {
      r = mix(0.05, 0.42, daylight)
      g = mix(0.045, 0.3, daylight)
      b = mix(0.05, 0.26, daylight)
    }
    if (isWall) {
      r = mix(0.07, 0.5, daylight) + 0.05 * dusk
      g = mix(0.05, 0.33, daylight)
      b = mix(0.05, 0.21, daylight)
    }
    if (isRoof) {
      r = mix(0.03, 0.3, daylight) + 0.04 * dusk
      g = mix(0.03, 0.16, daylight)
      b = mix(0.045, 0.14, daylight)
    }
    if (isWall && isDoor) {
      r = mix(0.03, 0.22, daylight)
      g = mix(0.025, 0.13, daylight)
      b = mix(0.03, 0.09, daylight)
    }
    if (isWall && isPane) {
      r = mix(0.5, 1, evening)
      g = mix(0.68, 0.78, evening)
      b = mix(0.8, 0.36, evening)
    }
  }
  // The light the windows throw on the hill, and the smoke: three puffs rising, growing and
  // thinning as they go.
  const spill = evening * 0.3 * exp(-(cx * cx + (cy - 0.02) * (cy - 0.02)) / 0.004) * (v < front ? 1 : 0.35)
  r = r + spill
  g = g + spill * 0.62
  b = b + spill * 0.2
  let smoke = 0
  for (const k of [0, 1, 2]) {
    const rise = fract(time * 0.06 + k / 3)
    const px = cx - 0.019 - 0.04 * rise * rise - 0.008 * sin(rise * 7 + k * 2)
    const py = cy - 0.086 - rise * 0.13
    const size2 = 0.008 + 0.024 * rise
    smoke = max(smoke, (1 - rise) * 0.42 * exp(-(px * px + py * py) / (size2 * size2)))
  }
  r = mix(r, mix(0.2, 0.86, daylight) + 0.1 * dusk, smoke)
  g = mix(g, mix(0.21, 0.86, daylight), smoke)
  b = mix(b, mix(0.26, 0.88, daylight), smoke)

  // Fireflies over the near hill after dark, one to a patch, wandering and winking.
  const flyX = floor(x / 0.05)
  const flyY = floor(v / 0.05)
  const fly = hash(flyX + 3, flyY + 41)
  const fx = x - (flyX + 0.3 + 0.4 * fract(fly * 13.1) + 0.14 * sin(time * 0.5 + fly * 30)) * 0.05
  const fy = v - (flyY + 0.3 + 0.4 * fract(fly * 71.3) + 0.14 * sin(time * 0.37 + fly * 17)) * 0.05
  const spark = fly > 0.7 && v < hill + 0.06 ? exp(-(fx * fx + fy * fy) / 0.000006) * max(sin(time * (0.7 + fly) + fly * 50), 0) * night * (1 + near) : 0
  r = r + spark * 0.85
  g = g + spark
  b = b + spark * 0.35

  // A little light where the pointer is and where a ring passes.
  const touch = 0.035 * near + 0.09 * ring
  return vec4(r + touch, g + touch, b + touch * 0.9, 1)
})

export default shader({ fps: 30, passes: [clouds, valley] })
