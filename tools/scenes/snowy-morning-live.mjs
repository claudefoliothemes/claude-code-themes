// Snowy Morning Live's picture for wherever its shader (tools/shaders/snowy-morning-live.ts) does
// not play: the same morning drawn as flat shapes from the same measures. The mountains, the four
// snowfields, the pines, and the cabin stand where the shader puts them. Snow falls in three
// layers, the smoke and the window's light waver, all in steps on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const X = (x) => 928 + x * 1000
const Y = (y) => 1000 - y * 1000
const { sin, abs, floor } = Math
const fract = (z) => z - floor(z)
const tri = (z) => 1 - 2 * abs(fract(z) - 0.5)
// As in the shader: the far mountains and the four snowfields, far to near.
const peaks = (x) => 0.55 + 0.15 * tri(x * 1.15 + 0.914) + 0.05 * tri(x * 3.7 + 0.6) + 0.018 * tri(x * 9.1 + 0.1)
const fieldA = (x) => 0.5 + 0.03 * sin(x * 2.1 + 0.5) + 0.012 * sin(x * 5.3)
const fieldB = (x) => 0.4 + 0.045 * sin(x * 1.7 + 2) + 0.015 * sin(x * 4.1 + 1)
const fieldC = (x) => 0.27 + 0.05 * sin(x * 1.3 + 4.2) + 0.02 * sin(x * 3.3)
const fieldD = (x) => 0.12 + 0.035 * sin(x * 1.9 + 1) + 0.012 * sin(x * 4.7 + 2)
const SUN = [0.53, 0.845]
const HUT = { x: 0.535, y: 0.205, half: 0.062, wall: 0.064, roof: 0.052 }
const FLUE = [0.5, 0.335]
const PANE = [0.558, 0.238]
const BEHIND = [[-0.76, 0.235, 0.075, 0.42], [-0.5, 0.225, 0.06, 0.34], [0.652, 0.225, 0.065, 0.36], [0.425, 0.22, 0.045, 0.24], [-0.435, 0.215, 0.045, 0.22]]
const BEFORE = [[-0.605, 0.2, 0.085, 0.5], [-0.885, 0.18, 0.095, 0.56], [0.71, 0.17, 0.05, 0.21], [0.655, 0.07, 0.04, 0.15], [-0.69, 0.06, 0.045, 0.17]]

const pts = (list) => list.map(([x, y], i) => `${i ? 'L' : 'M'}${f(X(x))} ${f(Y(y))}`).join('') + 'z'
// Everything under a crest line, down to the foot of the picture.
const under = (crest) => {
  const line = []
  for (let x = -0.94; x <= 0.69; x += 0.02) line.push([x, crest(x)])
  return pts([[-0.94, -0.02], ...line, [0.69, crest(0.69)], [0.69, -0.02]])
}
// A pine: tiers that droop at their tips, each a shelf of snow over needles. `tiers` is 5 for the
// big ones and 3 for the small far ones; `k` names its two shades.
const pine = (cx, foot, w, h, tiers, k) => {
  let needles = ''
  let snow = ''
  const droop = tiers === 5 ? 0.34 : 0.5
  const narrow = tiers === 5 ? 0.72 : 0.7
  for (let t = 0; t < tiers; t++) {
    const at = (fr, part = 1) => { const dx = w * (1.05 - (t + narrow * fr) / tiers) * part; return [dx, foot + (h * (t + fr)) / tiers - droop * dx] }
    const [x0, y0] = at(0)
    const [xm, ym] = at(0.44)
    const [x1, y1] = at(1)
    const [i0, j0] = at(0, 0.7)
    const [im, jm] = at(0.44, 0.7)
    const mid = foot + (h * t) / tiers
    const top = foot + (h * (t + 1)) / tiers
    needles += pts([[cx - x0, y0], [cx, mid], [cx + x0, y0], [cx + x1, y1], [cx, top], [cx - x1, y1]])
    snow += pts([[cx - xm, ym], [cx, foot + (h * (t + 0.44)) / tiers], [cx + xm, ym], [cx + x1, y1], [cx, top + 0.004], [cx - x1, y1]])
    snow += pts([[cx + x0, y0], [cx + xm, ym], [cx + im, jm], [cx + i0, j0]]) + pts([[cx - x0, y0], [cx - xm, ym], [cx - im, jm], [cx - i0, j0]])
  }
  const trunk = tiers === 5 ? `<rect x="${f(X(cx - w * 0.09))}" y="${f(Y(foot + 0.06 * h))}" width="${f(w * 180)}" height="${f(h * 220)}" fill="#5a4038"/>` : ''
  return `${trunk}<path d="${needles}" fill="url(#smN${k})"/><path d="${snow}" fill="url(#smS${k})"/>`
}
// The two shades of a pine, dark to light across it, away from the sun and toward it.
const shades = (cx, w, k, pale) =>
  `<linearGradient id="smN${k}" gradientUnits="userSpaceOnUse" x1="${f(X(cx - w * 0.5))}" y1="0" x2="${f(X(cx + w * 0.5))}" y2="0"><stop offset="0" stop-color="${pale ? '#a9c5cc' : '#21525e'}"/><stop offset="1" stop-color="${pale ? '#bcd4d6' : '#3b7370'}"/></linearGradient>` +
  `<linearGradient id="smS${k}" gradientUnits="userSpaceOnUse" x1="${f(X(cx - w * 0.5))}" y1="0" x2="${f(X(cx + w * 0.5))}" y2="0"><stop offset="0" stop-color="${pale ? '#dfe9f8' : '#c2d9f5'}"/><stop offset="1" stop-color="${pale ? '#fbfcff' : '#fffef8'}"/></linearGradient>`
// The long blue shade a pine throws, away from the sun.
const cast = ([cx, foot, w, h]) => {
  const bx = cx
  const by = foot - 0.03
  return pts([[bx - 0.17 * w, by + 0.52 * w], [bx + 0.17 * w, by - 0.52 * w], [bx - 0.95 * 0.8 * h, by - 0.31 * 0.8 * h]])
}

export default function scene() {
  const rnd = rng(0x5a0e)
  let defs = ''
  // The mountains, and the shaded face to the left of each peak's ridge.
  const sky = []
  for (let x = -0.94; x <= 0.69; x += 0.008) sky.push([x, peaks(x)])
  const range = pts([[-0.94, 0.4], ...sky, [0.69, 0.4]])
  let faces = ''
  for (const n of [-1, 0, 1, 2]) {
    const peak = (n + 0.5 - 0.914) / 1.15
    const ridge = []
    for (let y = 0.9; y >= 0.42; y -= 0.012) ridge.push([peak - 0.34 * (0.76 - y) + 0.014 * tri(y * 21 + 1), y])
    faces += pts([[peak - 0.4348, 0.42], [peak - 0.4348, 0.9], ...ridge])
  }
  // Small far pines along the two far fields.
  let far = ''
  let k = 0
  for (let col = -22; col < 17; col++) {
    if (rnd() < 0.3) continue
    const cx = (col + 0.5) * 0.042 + (rnd() - 0.5) * 0.012
    defs += shades(cx, 0.014, k, true)
    far += pine(cx, fieldA(cx) - 0.012, 0.014, 0.035 + 0.05 * rnd(), 3, k++)
  }
  let mid = ''
  for (let col = -12; col < 9; col++) {
    if (rnd() < 0.36) continue
    const cx = (col + 0.13) * 0.078 + (rnd() - 0.5) * 0.024
    defs += shades(cx, 0.026, k, true)
    mid += pine(cx, fieldB(cx) - 0.03, 0.026, 0.07 + 0.075 * rnd(), 3, k++)
  }
  const big = (list) => list.map(([cx, foot, w, h]) => { defs += shades(cx, w, k, false); return pine(cx, foot, w, h, 5, k++) }).join('')
  const behind = big(BEHIND)
  const before = big(BEFORE)
  const casts = [...BEHIND, ...BEFORE].map(cast).join('')

  // The cabin: walls with log lines, a door, a lit window, a chimney, and a slab of snow on the roof.
  const { x: hx, y: hy, half, wall, roof } = HUT
  const logs = Array.from({ length: 9 }, (_, i) => `M${f(X(hx - half))} ${f(Y(hy + 0.0107 * (i + 0.1)))}h${f(half * 2000)}`).join('')
  const hut =
    `<path d="${pts([[hx - half, hy], [hx - half, hy + wall], [hx, hy + wall + roof], [hx + half, hy + wall], [hx + half, hy]])}" fill="#8a5a41"/>` +
    `<path d="${pts([[hx + 0.02, hy], [hx + 0.02, hy + wall + roof * (1 - 0.02 / half)], [hx + half, hy + wall], [hx + half, hy]])}" fill="#a26c4d"/>` +
    `<path d="${logs}" stroke="#6b4433" stroke-width="2.2" fill="none"/>` +
    `<rect x="${f(X(hx - 0.025))}" y="${f(Y(hy + 0.044))}" width="22" height="44" fill="#4d332b"/>` +
    `<rect x="${f(X(PANE[0] - 0.0145))}" y="${f(Y(PANE[1] + 0.0135))}" width="29" height="27" fill="#ffd166" stroke="#573a2c" stroke-width="2.5" style="animation:sm-lamp ${onTick(3.2)}s steps(8,end) infinite"/>` +
    `<path d="M${f(X(PANE[0]))} ${f(Y(PANE[1] + 0.0135))}v27M${f(X(PANE[0] - 0.0145))} ${f(Y(PANE[1]))}h29" stroke="#573a2c" stroke-width="2.2"/>` +
    `<rect x="${f(X(FLUE[0] - 0.008))}" y="${f(Y(FLUE[1]))}" width="16" height="${f((FLUE[1] - hy - wall - 0.01) * 1000)}" fill="#8f5c4c"/>` +
    `<rect x="${f(X(FLUE[0] - 0.011))}" y="${f(Y(FLUE[1] + 0.005))}" width="22" height="10" fill="#f8fbff"/>` +
    `<path d="${pts([[hx - half - 0.016, hy + wall - 0.0134 - 0.008], [hx, hy + wall + roof - 0.008], [hx + half + 0.016, hy + wall - 0.0134 - 0.008], [hx + half + 0.016, hy + wall - 0.0134 + 0.001], [hx, hy + wall + roof + 0.001], [hx - half - 0.016, hy + wall - 0.0134 + 0.001]])}" fill="#c2d9f5"/>` +
    `<path d="${pts([[hx - half - 0.016, hy + wall - 0.0134 + 0.001], [hx, hy + wall + roof + 0.001], [hx, hy + wall + roof + 0.018], [hx - half - 0.016, hy + wall - 0.0134 + 0.018]])}" fill="#e6effb"/>` +
    `<path d="${pts([[hx, hy + wall + roof + 0.001], [hx + half + 0.016, hy + wall - 0.0134 + 0.001], [hx + half + 0.016, hy + wall - 0.0134 + 0.018], [hx, hy + wall + roof + 0.018]])}" fill="#fffef8"/>` +
    `<path d="${pts([[hx - half - 0.02, hy - 0.004], [hx - half - 0.02, hy + 0.004], [hx, hy + 0.012], [hx + half + 0.02, hy + 0.004], [hx + half + 0.02, hy - 0.004]])}" fill="#f8fbff"/>`
  const hutCast = pts([[hx - half, hy - 0.012], [hx - half, hy + 0.058], [hx - half - 0.13, hy - 0.042]])

  // The smoke: a thread that leans away as it rises.
  const thread = []
  for (let i = 0; i <= 12; i++) { const rise = i / 12; thread.push([FLUE[0] - 0.1 * rise * rise + 0.014 * rise * sin(rise * 9), FLUE[1] + 0.3 * rise]) }
  const smoke = thread.map(([x, y], i) => `${i ? 'L' : 'M'}${f(X(x))} ${f(Y(y))}`).join('')

  // Falling snow in three layers. Each layer is drawn twice, one picture's height apart, and
  // slides down by that much, so it never runs out.
  const fall = [[70, 2.2, 40], [46, 3.4, 26], [26, 5.6, 16]].map(([count, size, secs], n) => {
    let dots = ''
    for (let i = 0; i < count; i++) {
      const x = f(rnd() * W)
      const y = rnd() * H
      dots += `<circle cx="${x}" cy="${f(y)}" r="${f(size * (0.7 + 0.5 * rnd()))}"/><circle cx="${x}" cy="${f(y - H)}" r="${f(size * (0.7 + 0.5 * rnd()))}"/>`
    }
    return `<g fill="#fff" stroke="#a9c4ec" stroke-width="${n === 2 ? 1.4 : 1}" opacity="${[0.75, 0.9, 0.7][n]}" style="animation:sm-fall ${onTick(secs)}s steps(${secs * 10},end) infinite">${dots}</g>`
  }).join('')

  return svgDoc({
    defs:
      `<linearGradient id="smSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8d9fb"/><stop offset=".3" stop-color="#dbe6f5"/><stop offset=".56" stop-color="#fbede3"/></linearGradient>` +
      `<radialGradient id="smGlow"><stop offset="0" stop-color="#fff3d0" stop-opacity=".85"/><stop offset="1" stop-color="#fff3d0" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="smLamp"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".5"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="smA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5fb"/><stop offset="1" stop-color="#e6eefa"/></linearGradient>` +
      `<linearGradient id="smB" gradientUnits="userSpaceOnUse" x1="0" y1="${f(Y(0.44))}" x2="0" y2="${f(Y(0.27))}"><stop offset="0" stop-color="#f7f9fd"/><stop offset="1" stop-color="#e3ecfa"/></linearGradient>` +
      `<linearGradient id="smC" gradientUnits="userSpaceOnUse" x1="0" y1="${f(Y(0.31))}" x2="0" y2="${f(Y(0.13))}"><stop offset="0" stop-color="#fbfcff"/><stop offset="1" stop-color="#dfeafb"/></linearGradient>` +
      `<linearGradient id="smD" gradientUnits="userSpaceOnUse" x1="0" y1="${f(Y(0.16))}" x2="0" y2="${f(Y(0))}"><stop offset="0" stop-color="#fdfeff"/><stop offset="1" stop-color="#e2ecfb"/></linearGradient>` +
      `<clipPath id="smRange"><path d="${range}"/></clipPath>` +
      `<filter id="smSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>` +
      `<linearGradient id="smCalm"><stop offset=".15" stop-color="#f4f8fc" stop-opacity=".62"/><stop offset=".22" stop-color="#f4f8fc" stop-opacity="0"/><stop offset=".26" stop-color="#f4f8fc" stop-opacity="0"/><stop offset=".41" stop-color="#f4f8fc" stop-opacity=".78"/><stop offset=".76" stop-color="#f4f8fc" stop-opacity=".78"/><stop offset=".9" stop-color="#f4f8fc" stop-opacity="0"/></linearGradient>` +
      defs,
    css:
      `@keyframes sm-fall{to{transform:translateY(${H}px)}}@keyframes sm-lamp{0%,100%{fill:#ffd166}50%{fill:#ffc04d}}` +
      '@keyframes sm-smoke{0%,100%{opacity:.5}50%{opacity:.32}}',
    body:
      `<rect width="${W}" height="${H}" fill="url(#smSky)"/>` +
      `<g filter="url(#smSoft)" fill="#fff" opacity=".6"><ellipse cx="420" cy="150" rx="260" ry="26"/><ellipse cx="980" cy="240" rx="320" ry="22"/><ellipse cx="1300" cy="90" rx="200" ry="20"/></g>` +
      `<circle cx="${f(X(SUN[0]))}" cy="${f(Y(SUN[1]))}" r="260" fill="url(#smGlow)"/><circle cx="${f(X(SUN[0]))}" cy="${f(Y(SUN[1]))}" r="41" fill="#fffbe6"/>` +
      `<path d="${range}" fill="#f6f8fc"/><g clip-path="url(#smRange)"><path d="${faces}" fill="#c9dbf3"/></g>` +
      `<path d="${under(fieldA)}" fill="url(#smA)"/>${far}` +
      `<path d="${under(fieldB)}" fill="url(#smB)"/>${mid}` +
      `<path d="${under(fieldC)}" fill="url(#smC)"/><path d="${under(fieldD)}" fill="url(#smD)"/>` +
      `<path d="${casts}${hutCast}" fill="#aec8ee" opacity=".42"/>` +
      `${behind}${hut}<circle cx="${f(X(PANE[0]))}" cy="${f(Y(PANE[1] - 0.02))}" r="70" fill="url(#smLamp)"/>` +
      `<g filter="url(#smSoft)"><path d="${smoke}" stroke="#aab3c4" stroke-width="16" stroke-linecap="round" fill="none" style="animation:sm-smoke ${onTick(5)}s steps(10,end) infinite"/></g>` +
      `${before}${fall}` +
      `<rect width="${W}" height="${H}" fill="url(#smCalm)"/>`,
  })
}
