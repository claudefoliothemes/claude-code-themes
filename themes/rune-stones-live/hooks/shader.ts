// Rune Stones Live. A ring of standing stones on a northern moor at night, each cut with a column
// of runes that glow blue-green, the light climbing each stone in a slow pulse. A full moon hangs
// over far mountains, stars turn on and off, mist lies along the ground and drifts between the
// stones, and motes of light rise out of the grass. Every pointer makes the runes near it flare
// and draws the motes up brighter, and a press sends a ring out across the moor that lights each
// rune as it passes.
// One pass, plain numbers, measured in hundredths of the height so the picture keeps its shape.
// Every rune is a few straight strokes read from a table, as the old letters were cut.
import { abs, clamp, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, table, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// Eight runes of the elder row, four strokes each (a stroke is from x, y to x, y in a box one
// wide and two tall; a rune with fewer strokes repeats its first): fehu, uruz, thurisaz, ansuz,
// raido, gebo, tiwaz, algiz.
const STROKES = table([
  [-0.2, -1, -0.2, 1], [-0.2, 0.2, 0.4, 0.9], [-0.2, -0.3, 0.4, 0.4], [-0.2, -1, -0.2, 1],
  [-0.3, -1, -0.3, 1], [-0.3, 1, 0.3, 0.4], [0.3, 0.4, 0.3, -1], [-0.3, -1, -0.3, 1],
  [-0.2, -1, -0.2, 1], [-0.2, 0.5, 0.3, 0], [0.3, 0, -0.2, -0.5], [-0.2, -1, -0.2, 1],
  [-0.2, -1, -0.2, 1], [-0.2, 1, 0.35, 0.4], [-0.2, 0.4, 0.35, -0.2], [-0.2, -1, -0.2, 1],
  [-0.25, -1, -0.25, 1], [-0.25, 1, 0.3, 0.5], [0.3, 0.5, -0.25, 0], [-0.25, 0, 0.3, -1],
  [-0.4, -0.8, 0.4, 0.8], [-0.4, 0.8, 0.4, -0.8], [-0.4, -0.8, 0.4, 0.8], [-0.4, 0.8, 0.4, -0.8],
  [0, -1, 0, 1], [0, 1, -0.4, 0.45], [0, 1, 0.4, 0.45], [0, -1, 0, 1],
  [0, -1, 0, 1], [0, 0.1, -0.4, 0.9], [0, 0.1, 0.4, 0.9], [0, -1, 0, 1],
])

const moor = picture(p => {
  const unit = size.y / 100
  const wide = size.x / unit
  const x = p.point.x / unit
  const y = p.point.y / unit

  // What the pointers do here: light the runes nearby, and a press's ring of light.
  let near = 0
  let wave = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 1, 0, 1))
    const dx = x - finger.at.x / unit
    const dy = y - finger.at.y / unit
    const d = sqrt(dx * dx + dy * dy)
    near = max(near, here * exp(-d / 22))
    wave = max(wave, finger.down * exp(-finger.age * 0.9) * clamp(1 - abs(d - finger.age * 60) / 9, 0, 1))
  }

  // The sky: deep blue overhead, green-blue low down, stars, and a full moon with a halo.
  const up = clamp((y - 30) / 70, 0, 1)
  let red = mix(0.05, 0.015, up)
  let green = mix(0.13, 0.03, up)
  let blue = mix(0.17, 0.09, up)
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  const sc = floor(x / 5.2)
  const sr = floor(y / 5.2)
  const sp = hash(sc + 3, sr + 9)
  const sdx = x - (sc + 0.2 + 0.6 * fract(sp * 13.7)) * 5.2
  const sdy = y - (sr + 0.2 + 0.6 * fract(sp * 47.3)) * 5.2
  const star = (sp > 0.62 ? 1 : 0) * clamp(up * 2.4 - 0.5, 0, 1) * clamp(1.15 - sqrt(sdx * sdx + sdy * sdy) * 9, 0, 1) * (0.55 + 0.45 * sin(time * (0.5 + sp) + sp * 70))
  const mx = x - wide * 0.66
  const my = y - 79
  const moonAt = sqrt(mx * mx + my * my)
  const sea = 0.92 + 0.08 * sin(mx * 0.7 + 1) * sin(my * 0.8 + 2.3) - 0.05 * clamp(1 - ((mx + 1.5) * (mx + 1.5) + (my - 1) * (my - 1)) / 5, 0, 1)
  paint(0.9 * sea, 0.95 * sea, 0.92 * sea, clamp((6.5 - moonAt) * 2, 0, 1))
  const halo = 0.22 * exp(-moonAt / 9)
  red = red + star * 0.8 + halo * 0.6
  green = green + star * 0.9 + halo
  blue = blue + star + halo

  // Far mountains against the sky, and a nearer line of hills.
  const peaks = 40 + 9 * abs(sin(x * 0.031 + 1.2)) + 4 * sin(x * 0.083) + 1.5 * abs(sin(x * 0.27))
  paint(0.035, 0.07, 0.11, y < peaks ? 1 : 0)
  const hills = 30 + 4 * sin(x * 0.04 + 2) + 2 * sin(x * 0.11)
  paint(0.02, 0.05, 0.07, y < hills ? 1 : 0)
  // The moor: dark turf, a little lighter toward the horizon.
  const turf = clamp(y / 24, 0, 1)
  paint(mix(0.012, 0.03, turf), mix(0.03, 0.06, turf), mix(0.035, 0.07, turf), y < 24 ? 1 : 0)

  // Light from the runes, gathered as the stones are drawn and added at the end.
  let glow = 0

  // A standing stone: rough-sided, leaning a little, its top cut on a slant, lit by the moon
  // down one side, with moss at its foot and a column of runes up its face.
  const stone = (cx: number, base: number, tall: number, girth: number, seed: number, count: number) => {
    const rise = y - base
    const lean = 0.06 * rise * sin(seed * 3)
    const off = x - cx - lean
    const half = girth * (1 - 0.22 * rise / tall) + 0.5 * sin(rise * 0.31 + seed) + 0.3 * sin(rise * 0.83 + seed * 2)
    const top = tall - off * 0.35 * sin(seed * 5) - off * off * 0.05
    const inside = min(half - abs(off), min(top - rise, rise + 2))
    if (inside > 0) {
      const side = clamp(0.5 + off / (girth * 1.6), 0, 1)
      const blotch = 0.8 + 0.4 * hash(floor(x * 0.9 + seed * 7), floor(y * 0.9))
      const crack = fract(off * 0.6 + 0.8 * sin(rise * 0.18 + seed)) < 0.05 ? 0.6 : 1
      const rim = clamp(inside / 0.8, 0.35, 1)
      const lit = (0.07 + 0.2 * side * side) * blotch * crack * rim
      const moss = clamp(1 - rise / (tall * 0.22), 0, 1) * 0.6 * blotch
      red = mix(lit * 0.82, 0.02, moss)
      green = mix(lit * 0.95, 0.07, moss)
      blue = mix(lit * 1.1, 0.04, moss)
      // The runes: one cell for each, the strokes read from the table and cut into the stone.
      const each = (tall * 0.82) / count
      const cell = (rise - tall * 0.1) / each
      const row = floor(cell)
      if (row > -0.5 && row < count - 0.5) {
        const big = min(girth * 0.48, each * 0.36)
        const u = off / big
        const v = ((fract(cell) - 0.5) * each) / big
        const kind = floor(hash(row + 2, floor(seed * 10)) * 7.99) * 4
        let cut = 9
        for (let i = 0; i < 4; i++) {
          const s = STROKES.at(kind + i)
          const qx = u - s.x
          const qy = v - s.y
          const lx = s.z - s.x
          const ly = s.w - s.y
          const t = clamp((qx * lx + qy * ly) / (lx * lx + ly * ly), 0, 1)
          cut = min(cut, sqrt((qx - lx * t) * (qx - lx * t) + (qy - ly * t) * (qy - ly * t)))
        }
        // The light climbs the stone in a slow pulse; a pointer or a press adds to it.
        const pulse = clamp(0.3 + 0.7 * max(sin(time * 1.1 - row * 0.9 + seed * 4), 0) + 1.2 * near + 2 * wave, 0, 2)
        const groove = clamp(1.3 - cut / 0.13, 0, 1)
        paint(0.25 * pulse, 0.95 * pulse, 0.9 * pulse, groove)
        glow = glow + pulse * 0.45 * exp(-cut * cut * 5)
      }
    } else {
      // The light the runes throw on the air just beside the stone.
      glow = glow + 0.05 * clamp(1 + inside / 3, 0, 1) * clamp(rise / 6, 0, 1) * clamp((top - rise) / 6, 0, 1) * (0.6 + 0.4 * sin(time * 1.1 + seed * 4) + near + 2 * wave)
    }
  }
  if (x > wide * 0.37 && x < wide * 0.47) stone(wide * 0.42, 22, 30, 4.2, 2.2, 3)
  if (x > wide * 0.52 && x < wide * 0.6) stone(wide * 0.56, 24, 24, 3.6, 5.6, 2)
  if (x > wide * 0.65 && x < wide * 0.75) stone(wide * 0.7, 21, 34, 4.6, 7.7, 3)
  if (x < wide * 0.33) stone(wide * 0.245, 13, 64, 7.6, 1.3, 5)
  if (x > wide * 0.82) stone(wide * 0.9, 11, 72, 8.6, 4.1, 6)

  // Mist along the ground, drifting, and grass in front of it.
  const drift = time * 0.4
  const veil = clamp(0.55 + 0.45 * sin(x * 0.07 + drift * 0.3 + 2 * sin(y * 0.2 + drift * 0.1)), 0, 1) * clamp(1 - abs(y - 19) / 13, 0, 1)
  paint(0.3 + 0.5 * glow, 0.45 + 0.6 * glow, 0.5 + 0.6 * glow, veil * 0.3)
  const blade = 6 + 3.5 * hash(floor(x * 1.6), 3) + 1.2 * sin(x * 2.3 + time * 1.3 + floor(x * 1.6))
  paint(0.008, 0.028, 0.03, y < blade ? 1 : 0)

  // Motes of light rising out of the grass, each on a path of its own.
  const lane = floor(x / 6)
  const pick = hash(lane, 17)
  const climb = fract(time * (0.02 + 0.03 * pick) + pick * 9)
  const moteX = x - (lane + 0.5) * 6 - 1.6 * sin(time * 0.6 + pick * 30 + climb * 9)
  const moteY = y - 6 - climb * 62
  const mote = (pick > 0.45 ? 1 : 0) * exp(-(moteX * moteX + moteY * moteY) / 0.22) * (1 - climb) * (0.6 + near + wave)

  red = red + glow * 0.22 + mote * 0.4
  green = green + glow * 0.9 + mote
  blue = blue + glow * 0.85 + mote * 0.9
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), 1)
})

export default shader({ fps: 30, passes: [moor] })
