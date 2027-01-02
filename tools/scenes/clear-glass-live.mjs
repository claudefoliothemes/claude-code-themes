// Clear Glass Live's picture for wherever its shader (tools/shaders/clear-glass-live.ts) does
// not play: the same wallpaper and the same pieces of glass, drawn from the same measures. Four
// sheets of silk in blue, violet, magenta, and coral lie over deep blue, with a warm bloom low on
// the right and a cool one high on the left. Capsules, rounded squares, circles, and one ring of
// clear glass float beside the chat and along the foot of the window, each with a bright rim
// toward the light, a fainter one away from it, and a soft shadow beneath. A picture cannot bend
// what is behind the glass, so here each piece only brightens it a little. The pieces drift in
// steps on the shared 0.1 s tick, and a dark veil keeps the chat and the list of sessions easy to
// read. Our own artwork, vector.
import { H, W, f, svgDoc } from './_lib.mjs'

// As in the shader: window heights, y up, in a window this wide, this many seconds in.
const WIDE = W / H
const AT = 23
const X = (x) => x * H
const Y = (y) => H - y * H

// The sheets, from the top down: where the crest lies, as the shader has it, then the color at
// the crest and the color deep below it.
const SHEETS = [
  [(x, a) => 0.965 - 0.07 * a + 0.035 * Math.sin(x * 2.9 - AT * 0.04 + 5) + 0.014 * Math.sin(x * 6.7 + AT * 0.05 + 0.8), '#14306f', '#060b22'],
  [(x, a) => 0.76 + 0.16 * a + 0.1 * Math.sin(x * 2.1 + AT * 0.045 + 0.4) + 0.035 * Math.sin(x * 4.9 - AT * 0.06 + 2), '#4c27a4', '#0d0722'],
  [(x, a) => 0.5 - 0.22 * a + 0.11 * Math.sin(x * 1.7 - AT * 0.038 + 1.7) + 0.04 * Math.sin(x * 4.1 + AT * 0.052 + 0.3), '#a3268a', '#1a0619'],
  [(x, a) => 0.22 + 0.24 * a + 0.08 * Math.sin(x * 2.5 + AT * 0.05 + 3.2) + 0.03 * Math.sin(x * 5.7 - AT * 0.07 + 1.1), '#b05a3c', '#2c120b'],
]

// The solid pieces: the middle (in the picture), the whole length and height, how round the
// corners are, how far it is turned (degrees, clockwise), and how far and how slowly it drifts.
const LEFT = 0.2475 * WIDE
const RIGHT = 0.905 * WIDE
const PIECES = [
  [X(LEFT - 0.045), Y(0.655), 108, 284, 54, -5.7, -10, 18, 38],
  [X(LEFT + 0.035), Y(0.425), 90, 90, 45, 0, 14, -12, 30],
  [X(LEFT + 0.01), Y(0.235), 168, 168, 44, -11.5, -12, -14, 46],
  [X(RIGHT - 0.005), Y(0.735), 186, 186, 48, 8.6, 10, 16, 52],
  [X(RIGHT), Y(0.54), 188, 80, 40, 22.9, -12, -16, 34],
  [X(RIGHT - 0.03), Y(0.315), 116, 116, 58, 0, 12, 14, 42],
  [X(RIGHT + 0.058), Y(0.408), 58, 58, 29, 0, -10, -10, 28],
  [X(0.31 * WIDE), Y(0.078), 272, 72, 36, -1.1, 14, -5, 44],
  [X(0.43 * WIDE), Y(0.085), 66, 66, 33, 0, 12, 6, 32],
  [X(0.8 * WIDE), Y(0.075), 160, 68, 30, 2.9, -12, -5, 40],
]
// The ring, above the tall capsule.
const RING = [X(LEFT + 0.046), Y(0.892), 41, 13.5]

export default function scene() {
  let defs = '', css = '', sheets = '', glass = ''
  defs += `<linearGradient id="cgSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05081f"/><stop offset="1" stop-color="#0a0a2a"/></linearGradient>` +
    `<linearGradient id="cgRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".92"/><stop offset=".34" stop-color="#fff" stop-opacity=".2"/><stop offset=".66" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#ffd9c8" stop-opacity=".5"/></linearGradient>` +
    `<linearGradient id="cgBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".15"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#ffc9b0" stop-opacity=".14"/></linearGradient>` +
    `<radialGradient id="cgWarm"><stop offset="0" stop-color="#ff8a4a" stop-opacity=".32"/><stop offset=".5" stop-color="#ff7a3d" stop-opacity=".1"/><stop offset="1" stop-color="#ff7a3d" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="cgCool"><stop offset="0" stop-color="#5a6cff" stop-opacity=".42"/><stop offset=".5" stop-color="#6a4cff" stop-opacity=".14"/><stop offset="1" stop-color="#6a4cff" stop-opacity="0"/></radialGradient>` +
    `<filter id="cgSoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>` +
    `<filter id="cgSheen" x="-5%" y="-40%" width="110%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>` +
    // Calm over the list of sessions and behind the chat.
    `<linearGradient id="cgCalm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#04050d" stop-opacity=".5"/><stop offset=".14" stop-color="#04050d" stop-opacity=".5"/><stop offset=".2" stop-color="#04050d" stop-opacity="0"/><stop offset=".26" stop-color="#04050d" stop-opacity="0"/><stop offset=".41" stop-color="#04050d" stop-opacity=".74"/><stop offset=".8" stop-color="#04050d" stop-opacity=".74"/><stop offset=".865" stop-color="#04050d" stop-opacity="0"/><stop offset="1" stop-color="#04050d" stop-opacity="0"/></linearGradient>`

  // The sheets: each everything below its crest, bright along the crest and sinking into the
  // dark, with a soft line of light just under the crest.
  SHEETS.forEach(([crest, bright, dark], i) => {
    let line = '', top = H
    for (let px = 0; px <= W; px += 40) {
      const y = Y(crest(px / H, px / W - 0.5))
      top = Math.min(top, y)
      line += `${px ? 'L' : 'M'}${px} ${f(y)}`
    }
    defs += `<linearGradient id="cgS${i}" gradientUnits="userSpaceOnUse" x1="0" y1="${f(top)}" x2="0" y2="${f(top + 620)}"><stop offset="0" stop-color="${bright}"/><stop offset=".45" stop-color="${bright}" stop-opacity=".55"/><stop offset="1" stop-color="${dark}" stop-opacity=".9"/></linearGradient>`
    sheets += `<path d="${line}V${H}H0Z" fill="${dark}"/><path d="${line}V${H}H0Z" fill="url(#cgS${i})"/>` +
      `<path d="${line}" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="10" transform="translate(0 16)" filter="url(#cgSheen)"/>`
  })

  // A piece of glass: its shadow, its body a shade brighter than the air, the band along its
  // rim, and the rim itself, bright toward the light.
  const box = (w, h, r, inset = 0) => `x="${f(-w / 2 + inset)}" y="${f(-h / 2 + inset)}" width="${f(w - 2 * inset)}" height="${f(h - 2 * inset)}" rx="${f(Math.max(r - inset, 1))}"`
  PIECES.forEach(([cx, cy, w, h, r, turn, dx, dy, pace], i) => {
    css += `@keyframes cg-f${i}{0%{transform:translate(0,0)}100%{transform:translate(${dx}px,${dy}px)}}`
    glass += `<g style="animation:cg-f${i} ${pace}s steps(${pace * 10},end) infinite alternate"><g transform="translate(${f(cx)} ${f(cy)})rotate(${turn})">` +
      `<rect ${box(w, h, r)} fill="#02030a" fill-opacity=".34" transform="translate(7 11)" filter="url(#cgSoft)"/>` +
      `<rect ${box(w, h, r)} fill="url(#cgBody)"/>` +
      `<rect ${box(w, h, r, 9)} fill="none" stroke="#fff" stroke-opacity=".06" stroke-width="16"/>` +
      `<rect ${box(w, h, r, 1.3)} fill="none" stroke="url(#cgRim)" stroke-width="2.6"/></g></g>`
  })
  const [rx, ry, big, half] = RING
  css += `@keyframes cg-ring{0%{transform:translate(0,0)}100%{transform:translate(12px,-10px)}}`
  glass += `<g style="animation:cg-ring 36s steps(360,end) infinite alternate"><g transform="translate(${f(rx)} ${f(ry)})">` +
    `<circle r="${big}" fill="none" stroke="#02030a" stroke-opacity=".34" stroke-width="${2 * half}" transform="translate(6 9)" filter="url(#cgSoft)"/>` +
    `<circle r="${big}" fill="none" stroke="url(#cgBody)" stroke-width="${2 * half}"/>` +
    `<circle r="${big}" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="${half}"/>` +
    `<circle r="${f(big + half - 1.3)}" fill="none" stroke="url(#cgRim)" stroke-width="2.6"/>` +
    `<circle r="${f(big - half + 1.3)}" fill="none" stroke="url(#cgRim)" stroke-width="2.2" transform="rotate(180)"/></g></g>`

  return svgDoc({
    defs,
    css,
    body: `<rect width="${W}" height="${H}" fill="url(#cgSky)"/>${sheets}` +
      `<circle cx="${f(W * 0.867)}" cy="${f(Y(0.322))}" r="520" fill="url(#cgWarm)"/><circle cx="${f(W * 0.273)}" cy="${f(Y(0.638))}" r="520" fill="url(#cgCool)"/>` +
      glass +
      `<rect width="${W}" height="${H}" fill="url(#cgCalm)"/>`,
  })
}
