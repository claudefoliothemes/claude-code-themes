// Voxel Island Live. Small islands built from cubes float in a dusk sky, seen from one corner the
// way a model on a table is. At one side of the chat an island carries a cabin with lit windows,
// a lantern on a post, a sandy path, and two round trees. At the other a taller island has a
// snowy rock, a pine, and a stream that runs to the edge and pours off as a waterfall into mist.
// Two little islands and two block clouds hang far off behind the chat, and a wide grassy shelf
// with a pond, bushes, and flowers runs along the foot. Every cube shows three faces, the top
// lightest and the two sides darker, with a faint seam between blocks. Each island bobs at its own
// pace, the water runs, the lights flicker, fireflies rise, and the stars blink. A pointer is a warm
// lamp held near the cubes, and a press sends a ring out along which the blocks hop up in turn.
// The cubes are worked out once, by following each pixel's line of sight through the blocks it could
// meet; a second, smaller sheet remembers which column each pixel belongs to, so a whole column
// can hop together. The picture then only moves and lights what was made.
import { abs, buffer, clamp, exp, floor, fract, max, min, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// Placed from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
// Under this height is the shelf along the foot; above it, the floating things.
const SPLIT = 0.275
// The most a block hops, in window heights.
const HOP = 0.024
// The window is shared out between seven things made of cubes: the cabin island, the waterfall
// island, two far islands, two clouds, and the shelf. For each: where its corner block sits on the
// screen (across and up), the length of a cube's edge, and a number to shuffle its looks.
const PLACE = table([[-0.565, 0.695, 0.026, 1], [0.52, 0.654, 0.026, 2], [-0.2, 0.798, 0.016, 3], [0.2, 0.565, 0.015, 4], [-0.19, 0.457, 0.019, 5], [0.19, 0.922, 0.019, 6], [-0.128, 0.215, 0.03, 7]])
// How far its blocks reach along each of the two ground directions, how far front to back for the
// flat ones, and how deep its underside hangs.
const REACH = table([[10, 10, 999, 5.5], [9, 8, 999, 6], [6, 6, 999, 3.5], [6, 6, 999, 3.5], [99, 99, 12, 0], [99, 99, 12, 0], [99, 99, 10, 0]])

// What a pixel sees. With `want` 0 it answers the color (xyz) and how much the spot glows by itself
// (w). With `want` 1 it answers where the column it belongs to stands, as parts of the window (xy),
// and which face it is (z): 1 a top, 2 a right side, 3 a left side, 4 still water, 5 falling water.
const trace = (x: number, y: number, want: number) => {
  const r = y < SPLIT ? 6 : x < -0.385 ? 0 : x > 0.375 ? 1 : x < 0 ? (y > 0.55 ? 2 : 4) : y > 0.72 ? 5 : 3
  const place = PLACE.at(r)
  const reach = REACH.at(r)
  const edge = place.z
  const seed = place.w
  const flat = r > 3.5 ? 1 : 0
  const half = r < 0.5 ? 5 : r < 1.5 ? 4 : 3
  const depth = reach.w

  // The line of sight runs down through the blocks one step along each ground direction for each
  // step down. Here is where it would meet the ground level, in blocks.
  const across = (x - place.x) / (0.866 * edge)
  const away = (place.y - y) / (0.5 * edge)
  const i0 = (across + away) / 2
  const j0 = (away - across) / 2
  const dj = j0 - i0
  const jb = floor(dj)
  const part = dj - jb
  const lowest = flat > 0.5 ? -99 : 0
  const sMax = min(min(reach.x, reach.y - dj), (reach.z - dj) / 2)
  const sMin = max(max(lowest, lowest - dj), flat > 0.5 ? -dj / 2 : -999)

  // One column of blocks: the ground from gBot up to gTop, and something standing on or over it
  // from fBot to fTop. `surf` is what the ground's top is (0 grass, 1 path, 2 water, 3 stone,
  // 4 snow, 5 flowers, 9 cloud), `kind` what stands there (1 a round tree, 3 the cabin, 4 the
  // lantern, 5 a pine, 6 the waterfall), and `trunk` how many of its lowest blocks are trunk.
  let gBot = 0
  let gTop = 0
  let fBot = 0
  let fTop = 0
  let surf = 0
  let kind = 0
  let trunk = 0
  const tree = (ci: number, cj: number, ti: number, tj: number, tall: number, leaves: number, corners: number) => {
    const ai = abs(ci - ti)
    const aj = abs(cj - tj)
    if (ai < 0.5 && aj < 0.5) {
      fBot = 0
      fTop = tall + leaves + 1
      kind = 1
      trunk = tall
    } else if (ai + aj < 1.5) {
      fBot = tall
      fTop = tall + leaves
      kind = 1
      trunk = 0
    } else if (corners > 0.5 && ai < 1.5 && aj < 1.5) {
      fBot = tall + 1
      fTop = tall + leaves - 1
      kind = 1
      trunk = 0
    }
  }
  const pine = (ci: number, cj: number, ti: number, tj: number) => {
    const ai = abs(ci - ti)
    const aj = abs(cj - tj)
    if (ai < 0.5 && aj < 0.5) {
      fBot = 0
      fTop = 7
      kind = 5
      trunk = 1
    } else if (ai + aj < 1.5) {
      fBot = 1
      fTop = 5
      kind = 5
      trunk = 0
    } else if (ai < 1.5 && aj < 1.5) {
      fBot = 1
      fTop = 3
      kind = 5
      trunk = 0
    }
  }
  const column = (ci: number, cj: number) => {
    gBot = 0
    gTop = 0
    fBot = 0
    fTop = 0
    surf = 0
    kind = 0
    trunk = 0
    const own = hash(ci + seed * 13.7, cj + seed * 5.3)
    if (flat < 0.5) {
      // A floating island: round, flat on top, hanging to a ragged point underneath.
      const di = (ci + 0.5 - half) / half
      const dj2 = (cj + 0.5 - half) / half
      const far = sqrt(di * di + dj2 * dj2)
      const stream = r > 0.5 && r < 1.5 && abs(cj - 4) < 0.5 && ci > 2.5 && ci < 7.5 ? 1 : 0
      if (far < 0.95 + 0.12 * (own - 0.5) || stream > 0.5) {
        gTop = 0
        // The underside hangs deepest a little toward the viewer, so its point shows.
        const dip = (di - 0.22) * (di - 0.22) + (dj2 - 0.22) * (dj2 - 0.22)
        gBot = -1 - floor(max(1 - dip, 0) * depth + own * 1.5)
        surf = fract(own * 7.31) > 0.86 ? 5 : 0
        if (r < 0.5) {
          // The cabin island: a step up at the back, a boulder, and a path from the door.
          gTop = ci + cj < 6.5 ? 1 : 0
          if (abs(ci - 8) < 0.5 && abs(cj - 4) < 0.5) {
            gTop = 1
            surf = 3
          }
          if (abs(ci - 5) < 0.5 && cj > 5.5) surf = 1
        } else if (r < 1.5) {
          // The waterfall island: a rock that climbs to a snowy point at the back, and a stream.
          const climb = clamp(6 - ci - cj, 0, 4)
          gTop = climb
          if (climb > 0.5) surf = climb > 2.5 ? 4 : 3
          if (stream > 0.5) {
            gTop = -1
            gBot = min(gBot, -3)
            surf = 2
          }
        } else if (r > 2.5 && abs(ci - 2) < 0.5 && abs(cj - 4) < 0.5) {
          gTop = 1
          surf = 3
        }
      }
      if (r < 0.5) {
        if (ci > 3.5 && ci < 6.5 && cj > 2.5 && cj < 5.5) {
          fBot = 0
          fTop = abs(ci - 5) < 0.5 && abs(cj - 4) < 0.5 ? 5 : 4
          kind = 3
        }
        if (abs(ci - 6) < 0.5 && abs(cj - 8) < 0.5) {
          fBot = 0
          fTop = 3
          kind = 4
        }
        tree(ci, cj, 2, 5, 3, 3, 1)
        tree(ci, cj, 3, 8, 2, 2, 0)
      } else if (r < 1.5) {
        if (abs(ci - 8) < 0.5 && abs(cj - 4) < 0.5) {
          fBot = -6
          fTop = -1
          kind = 6
        }
        pine(ci, cj, 5, 6)
        tree(ci, cj, 6, 2, 2, 2, 0)
      } else if (r < 2.5) {
        tree(ci, cj, 2, 3, 2, 2, 0)
      } else {
        pine(ci, cj, 3, 2)
      }
    } else {
      const a = ci - cj
      const b = ci + cj
      if (r < 5.5) {
        // A cloud: a low wide heap, two blocks high in the middle.
        const q = (a * a) / 27 + ((b - 6) * (b - 6)) / 17.6
        if (q < 1 + 0.3 * (own - 0.5)) {
          gTop = 1 + ((a * a) / 9 + ((b - 6) * (b - 6)) / 6.25 < 1 ? 1 : 0)
          surf = 9
        }
      } else if (b > floor(hash(a + 40.5, 3.3) * 2.6) - 0.5 && b < 9.5) {
        // The shelf: grass with a pond, stones, flowers, and bushes.
        gBot = -6
        surf = own < 0.1 ? 5 : 0
        if (own > 0.965) {
          gTop = 1
          surf = 3
        }
        if (((a + 13) * (a + 13)) / 16 + ((b - 5.5) * (b - 5.5)) / 5 < 1) {
          gTop = 0
          surf = 2
        } else if (own > 0.9 && own < 0.965 && b > 3.5) {
          fBot = 0
          fTop = own > 0.94 ? 2 : 1
          kind = 1
        }
      }
    }
  }

  // The first block the line of sight meets, looking through one column at a time from the near
  // side: its column, its level, which face shows (1 top, 2 right, 3 left), and whether it is the
  // ground or what stands on it.
  let found = 0
  let hI = 0
  let hJ = 0
  let hK = 0
  let hFace = 0
  let hFeat = 0
  let hBot = 0
  let hGround = 0
  let hSurf = 0
  let hKind = 0
  let hTrunk = 0
  let hS = 0
  let hUp = 0
  const probe = (ci: number, cj: number, sLo: number, sHi: number, face: number) => {
    if (found < 0.5 && sHi > sLo + 0.0001) {
      column(ci, cj)
      const kHi = sHi - i0
      const kLo = sLo - i0
      if (fTop > fBot && fTop > kLo && fBot < kHi) {
        found = 1
        hFeat = 1
        hBot = fBot
        hFace = kHi > fTop ? 1 : face
        hK = kHi > fTop ? fTop - 1 : floor(kHi - 0.0005)
        hS = kHi > fTop ? fTop + i0 : sHi
      } else if (gTop > gBot && gTop > kLo && gBot < kHi) {
        found = 1
        hFeat = 0
        hBot = gBot
        hFace = kHi > gTop ? 1 : face
        hK = kHi > gTop ? gTop - 1 : floor(kHi - 0.0005)
        hS = kHi > gTop ? gTop + i0 : sHi
      }
      if (found > 0.5) {
        hI = ci
        hJ = cj
        hGround = gTop
        hSurf = surf
        hKind = kind
        hTrunk = trunk
        hUp = kHi
      }
    }
  }
  const start = floor(sMax - 0.0001)
  for (const n of range(10)) {
    const c = start - n
    probe(c, c + jb + 1, max(c + 1 - part, sMin), min(c + 1, sMax), 2)
    probe(c, c + jb, max(c, sMin), min(c + 1 - part, sMax), 3)
  }

  // The sky: indigo above, a violet glow low down.
  const lift = smoothstep(0.25, 0.95, y)
  const glow = exp(-((y - 0.27) * (y - 0.27)) / 0.03)
  let red = 0.13 - 0.1 * lift + 0.15 * glow
  let green = 0.06 - 0.03 * lift + 0.035 * glow
  let blue = 0.2 - 0.1 * lift + 0.07 * glow
  let lit = 0
  let face = 0
  if (found > 0.5) {
    const rel = hK - hBot
    const below = hGround - 1 - hK
    const own = hash(hI * 1.7 + hK * 13.1 + seed, hJ * 2.3 - hK * 7.9)
    // Where on the face this is, to draw the seam between blocks and to place a window.
    const fa = hFace < 1.5 ? fract(hS) : hFace < 2.5 ? fract(hS + dj) : fract(hS)
    const fb = hFace < 1.5 ? fract(hS + dj) : fract(hUp)
    if (hFeat > 0.5) {
      if (hKind < 1.5) {
        // A round tree or a bush.
        red = rel < hTrunk ? 0.42 : 0.2 + 0.08 * own
        green = rel < hTrunk ? 0.27 : 0.56 + 0.13 * own
        blue = rel < hTrunk ? 0.16 : 0.27 + 0.06 * own
      } else if (hKind < 3.5) {
        // The cabin: plank walls, a red roof, two lit windows, and a door.
        const plank = fract(rel / 2) > 0.25 ? 0.9 : 1
        red = rel > 2.5 ? 0.72 : 0.68 * plank
        green = rel > 2.5 ? 0.25 : 0.47 * plank
        blue = rel > 2.5 ? 0.2 : 0.29 * plank
        const pane = fa > 0.2 && fa < 0.8 && fb > 0.22 && fb < 0.82 && abs(rel - 1) < 0.5 ? 1 : 0
        const first = hFace > 1.5 && hFace < 2.5 && abs(hI - 6) < 0.5 && abs(hJ - 4) < 0.5 ? 1 : 0
        const second = hFace > 2.5 && abs(hI - 4) < 0.5 && abs(hJ - 5) < 0.5 ? 1 : 0
        if (pane > 0.5 && first + second > 0.5) {
          red = 1
          green = 0.82
          blue = 0.42
          lit = 1
        }
        if (hFace > 2.5 && abs(hI - 5) < 0.5 && abs(hJ - 5) < 0.5 && rel < 1.5 && fa > 0.16 && fa < 0.84) {
          red = 0.27
          green = 0.16
          blue = 0.09
        }
      } else if (hKind < 4.5) {
        // The lantern on its post.
        red = rel > 1.5 ? 1 : 0.22
        green = rel > 1.5 ? 0.84 : 0.16
        blue = rel > 1.5 ? 0.45 : 0.13
        lit = rel > 1.5 ? 1 : 0
      } else if (hKind < 5.5) {
        red = rel < hTrunk ? 0.38 : 0.1 + 0.05 * own
        green = rel < hTrunk ? 0.24 : 0.4 + 0.11 * own
        blue = rel < hTrunk ? 0.15 : 0.3 + 0.06 * own
      } else {
        red = 0.36
        green = 0.63
        blue = 0.96
        lit = 0.12
      }
    } else if (hSurf > 8.5) {
      red = 0.86
      green = 0.84
      blue = 0.96
    } else if (below < 0.5) {
      // The top block of the ground.
      const bloom = hSurf > 4.5 && hFace < 1.5 ? 1 : 0
      const tint = fract(own * 5.7)
      red = hSurf < 0.5 || hSurf > 4.5 ? (hFace < 1.5 ? 0.34 + 0.06 * own : 0.29) : hSurf < 1.5 ? 0.8 : hSurf < 2.5 ? 0.25 : hSurf < 3.5 ? 0.56 : 0.92
      green = hSurf < 0.5 || hSurf > 4.5 ? (hFace < 1.5 ? 0.68 + 0.07 * own : 0.55) : hSurf < 1.5 ? 0.7 : hSurf < 2.5 ? 0.55 : hSurf < 3.5 ? 0.57 : 0.94
      blue = hSurf < 0.5 || hSurf > 4.5 ? (hFace < 1.5 ? 0.27 : 0.24) : hSurf < 1.5 ? 0.48 : hSurf < 2.5 ? 0.92 : hSurf < 3.5 ? 0.63 : 1
      if (bloom > 0.5 && fa > 0.25 && fa < 0.75 && fb > 0.25 && fb < 0.75) {
        red = tint < 0.4 ? 0.96 : tint < 0.75 ? 0.99 : 0.97
        green = tint < 0.4 ? 0.46 : tint < 0.75 ? 0.86 : 0.95
        blue = tint < 0.4 ? 0.62 : tint < 0.75 ? 0.32 : 0.93
      }
      lit = hSurf > 1.5 && hSurf < 2.5 ? 0.08 : 0
    } else if (below > 2.5 || hSurf > 2.5) {
      // Stone, with a little ore and moss in it.
      const ore = fract(own * 9.13)
      red = ore > 0.93 ? 0.25 : ore < 0.09 ? 0.3 : 0.43
      green = ore > 0.93 ? 0.78 : ore < 0.09 ? 0.46 : 0.44
      blue = ore > 0.93 ? 0.72 : ore < 0.09 ? 0.3 : 0.51
      lit = ore > 0.93 ? 0.3 : 0
    } else {
      red = 0.5
      green = 0.34
      blue = 0.23
    }
    // Three faces, three shades; each block a touch lighter or darker than the next, a seam
    // between blocks, and the sides darker the deeper they hang. Clouds are softer.
    const soft = hSurf > 8.5 ? 1 : 0
    const side = hFace < 1.5 ? 1 : hFace < 2.5 ? 0.74 + 0.1 * soft : 0.52 + 0.18 * soft
    const seam = smoothstep(0, 0.07, min(min(fa, 1 - fa), min(fb, 1 - fb)))
    const hang = hFeat < 0.5 && hFace > 1.5 ? 1 - 0.045 * min(below, 6) : 1
    // The shelf lies in the shade of the two islands above it.
    const shadow = r > 5.5 && hFace < 1.5 ? 1 - 0.32 * exp(-((x + 0.565) * (x + 0.565)) / 0.02) - 0.32 * exp(-((x - 0.52) * (x - 0.52)) / 0.014) : 1
    const shade = side * (0.9 + 0.2 * own) * (0.85 + 0.15 * seam) * hang * shadow * (lit > 0.9 ? 1.4 : 1)
    red = red * shade
    green = green * shade
    blue = blue * shade
    face = hKind > 5.5 && hFeat > 0.5 ? 5 : hFeat < 0.5 && hSurf > 1.5 && hSurf < 2.5 && hFace < 1.5 ? 4 : hFace
  }
  const wide = size.x / size.y
  const standX = (place.x + (hI - hJ) * 0.866 * edge) / wide + MIDDLE
  const standY = place.y - (hI + hJ + 1) * 0.5 * edge + hGround * edge
  return want > 0.5 ? vec4(standX, standY, face, lit) : vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), lit)
}

// xyz: color. w: how much the spot glows by itself.
const isle = buffer({ once: true, filter: 'linear' }, p => trace((p.uv.x - MIDDLE) * (size.x / size.y), p.uv.y, 0))

// Which column each spot belongs to (xy, where it stands) and which face it is (z).
const columns = buffer({ scale: 0.5, once: true, float: 16, filter: 'nearest' }, p => trace((p.uv.x - MIDDLE) * (size.x / size.y), p.uv.y, 1))

// The pointer's lamp, the same all over: where it is, as parts of the window (xy), and how strong (z).
const lamp = buffer({ scale: 0.02, float: 16, filter: 'nearest' }, p => {
  let atX = 0
  let atY = 0
  let power = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const stronger = here > power ? 1 : 0
    atX = stronger > 0.5 ? finger.at.x / size.x : atX
    atY = stronger > 0.5 ? finger.at.y / size.y : atY
    power = max(power, here)
  }
  return vec4(atX, atY, power + 0 * p.uv.x, 0)
})

// The newest press, the same all over: where it landed (xy), how long ago (z), and whether there is one (w).
const struck = buffer({ scale: 0.02, float: 16, filter: 'nearest' }, p => {
  let atX = 0
  let atY = 0
  let age = 9
  for (const finger of pointers) {
    const newer = finger.down > 0.5 && finger.age < age ? 1 : 0
    atX = newer > 0.5 ? finger.at.x / size.x : atX
    atY = newer > 0.5 ? finger.at.y / size.y : atY
    age = newer > 0.5 ? finger.age : age
  }
  return vec4(atX, atY, age + 0 * p.uv.x, age < 5 ? 1 : 0)
})

const view = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const torch = lamp.sample(vec2(0.5, 0.5))
  const hit = struck.sample(vec2(0.5, 0.5))

  // Each island bobs at its own pace; the far ones and the clouds drift a little sideways too.
  const low = v < SPLIT ? 1 : 0
  const side = x < -0.385 ? 1 : x > 0.375 ? 2 : 0
  const bobLeft = 0.011 * sin(time * 0.52)
  const bobRight = 0.012 * sin(time * 0.44 + 1.7)
  const bob = low > 0.5 ? 0 : side > 1.5 ? bobRight : side > 0.5 ? bobLeft : 0.008 * sin(time * 0.37 + 3.1)
  const drift = low > 0.5 || side > 0.5 ? 0 : (0.007 * sin(time * 0.21)) / wide
  const su = u - drift
  const sv = v - bob

  // A press sends a ring out, and each column hops as the ring reaches where it stands. The column
  // a spot shows may be one that hopped up into it, so the look starts a hop lower.
  const hopOf = (c: vec4) => {
    const dx = (c.x + drift - hit.x) * wide
    const dy = c.y + bob - hit.y
    const ring = sqrt(dx * dx + dy * dy) - hit.z * 0.55
    return c.z > 0.5 ? clamp(hit.w * HOP * exp(-hit.z * 0.9) * exp(-(ring * ring) / 0.004), 0, HOP) : 0
  }
  const under = columns.sample(vec2(su, sv - HOP))
  const first = hopOf(under)
  const here = columns.sample(vec2(su, sv - first))
  const hop = here.z > 0.5 ? hopOf(here) : first
  const c = isle.sample(vec2(su, sv - hop))
  const face = here.z
  let red = c.x * (1 + 14 * hop)
  let green = c.y * (1 + 14 * hop)
  let blue = c.z * (1 + 14 * hop)

  // The lamp: tops catch it from anywhere, a side only when the lamp is on its side.
  const lx = (torch.x - u) * wide
  const ly = torch.y - v
  const near = torch.z * exp(-(lx * lx + ly * ly) / 0.035)
  const turn = clamp(lx * 7, -1, 1)
  const catches = face < 0.5 ? 0.12 : face > 1.5 && face < 2.5 ? 0.55 + 0.45 * turn : face > 2.5 && face < 3.5 ? 0.55 - 0.45 * turn : 1
  red = red + (red * 0.85 + 0.03) * near * catches
  green = green + (green * 0.62 + 0.018) * near * catches
  blue = blue + blue * 0.3 * near * catches

  // Windows and the lantern flicker, and throw a little light round them.
  const flicker = 0.84 + 0.16 * sin(time * 7.3) * sin(time * 2.9 + 1)
  const wy = v - bobLeft
  const windowA = (x + 0.5087) * (x + 0.5087) + (wy - 0.5845) * (wy - 0.5845)
  const windowB = (x + 0.5988) * (x + 0.5988) + (wy - 0.5975) * (wy - 0.5975)
  const post = (x + 0.61) * (x + 0.61) + (wy - 0.565) * (wy - 0.565)
  const warm = flicker * (0.16 * exp(-windowA / 0.0016) + 0.16 * exp(-windowB / 0.0016) + 0.24 * exp(-post / 0.0022) + 0.07 * exp(-post / 0.02)) + c.w * 0.3 * flicker
  red = red + warm
  green = green + warm * 0.72
  blue = blue + warm * 0.3

  // Water: the pond and the stream glint, and the fall runs down in bands of foam.
  const glint = face > 3.5 && face < 4.5 ? 0.07 * sin(time * 2.1 + here.x * 310 + here.y * 170) : 0
  const band = fract(v * 34 + time * 1.5 + here.x * 55)
  const foam = face > 4.5 ? 0.26 * smoothstep(0.62, 1, band) + 0.05 : 0
  red = red + glint + foam
  green = green + glint + foam
  blue = blue + glint + foam

  // Mist where the fall ends: three square puffs that rise, spread, and thin out.
  let mist = 0
  for (const k of range(3)) {
    const age = fract(time * 0.23 + k / 3)
    const mx = x - 0.61 - (k - 1) * 0.017 - 0.008 * sin(time * 0.5 + k * 2.1)
    const my = v - bobRight - 0.318 - age * 0.05
    const reach = 0.009 + 0.014 * age
    mist = mist + smoothstep(reach, reach * 0.7, max(abs(mx), abs(my))) * (1 - age) * 0.3
  }
  red = red + mist * 0.85
  green = green + mist * 0.88
  blue = blue + mist

  // Stars in the open sky, each a small square that blinks at its own pace.
  const starX = floor(p.point.x / 3)
  const starY = floor(p.point.y / 3)
  const chance = hash(starX * 1.37 + starY * 0.71 + 11.5, starY * 1.91 - starX * 0.53 + 3.5)
  const star = face < 0.5 && chance > 0.9962 ? (0.55 + 0.45 * sin(time * (1 + 3 * fract(chance * 97)) + chance * 400)) * smoothstep(0.3, 0.62, v) : 0
  red = red + star * 0.75
  green = green + star * 0.78
  blue = blue + star

  // Fireflies: small warm squares that wander up, each with a soft halo.
  let flies = 0
  for (const k of range(2)) {
    const many = 7 + 4 * k
    const gx = x * many + k * 3.7
    const gy = (v - time * (0.012 + 0.008 * k)) * many
    const own = fract(sin(floor(gx) * 12.9898 + floor(gy) * 78.233 + k * 37.7) * 43758.5453)
    const fx = fract(gx) - 0.5 - (fract(own * 17.13) - 0.5) * 0.6 - 0.1 * sin(time * 0.8 + own * 30)
    const fy = fract(gy) - 0.5 - (fract(own * 91.7) - 0.5) * 0.6
    const blink = 0.5 + 0.5 * sin(time * (2 + 3 * own) + own * 50)
    flies = flies + (own > 0.7 ? 1 : 0) * blink * (smoothstep(0.03, 0.018, max(abs(fx), abs(fy))) + 0.22 * exp(-(fx * fx + fy * fy) / 0.006))
  }
  red = red + flies * 0.95
  green = green + flies * 0.85
  blue = blue + flies * 0.35

  const calm = 1 - 0.6 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.55 * (ex * ex + ey * ey))
  return vec4(clamp(red * frame, 0, 1), clamp(green * frame, 0, 1), clamp(blue * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [isle, columns, lamp, struck, view] })
