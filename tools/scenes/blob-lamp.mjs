// A blob lamp up close: warm wax rising and sinking through violet liquid, lit from the bulb in
// the base, with wax pooled at the foot and a skin of it under the cap. This picture is the theme
// on its own wherever shaders do not play; where they do, tools/shaders/blob-lamp.ts draws the wax
// live, lets blobs melt into each other, and makes every pointer a blob of its own.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, svgDoc } from './_lib.mjs'

// Each blob: x, the top and bottom of its travel, radius, seconds for one trip, and where it starts.
const BLOBS = [[110, 150, 820, 78, 96, 20], [270, 240, 760, 56, 70, 44], [460, 120, 800, 70, 110, 8], [650, 260, 840, 48, 62, 30], [830, 170, 780, 66, 88, 60], [1010, 230, 830, 52, 74, 15], [1190, 130, 790, 74, 104, 52], [1360, 250, 810, 56, 66, 36], [1510, 160, 800, 64, 92, 70], [380, 420, 700, 40, 54, 12], [1100, 400, 720, 44, 58, 40]]

export default function scene() {
  let blobs = '', css = ''
  BLOBS.forEach(([x, top, bottom, r, secs, start], i) => {
    // Each blob rests at the bottom of its travel and rises from there, then sinks again.
    css += `@keyframes b-rise${i}{0%{transform:translateY(0)}100%{transform:translateY(${top - bottom}px)}}`
    blobs += `<g style="animation:b-rise${i} ${secs}s steps(${secs * 5},end) -${start}s infinite alternate">` +
      `<circle cx="${x}" cy="${bottom}" r="${f(r * 1.9)}" fill="url(#b-halo)"/><ellipse cx="${x}" cy="${bottom}" rx="${r}" ry="${f(r * 1.16)}" fill="url(#b-wax)"/>` +
      `<ellipse cx="${f(x - r * 0.28)}" cy="${f(bottom - r * 0.36)}" rx="${f(r * 0.34)}" ry="${f(r * 0.46)}" fill="#fff0c0" opacity=".34"/></g>`
  })
  // The pooled wax at the foot, with three swells, and the skin under the cap.
  const pool = `<path d="M0 ${H}V${H - 70}C140 ${H - 78} 260 ${H - 60} 380 ${H - 96}C440 ${H - 150} 520 ${H - 150} 580 ${H - 92}C700 ${H - 60} 760 ${H - 70} 820 ${H - 110}C870 ${H - 176} 960 ${H - 170} 1000 ${H - 100}C1100 ${H - 56} 1240 ${H - 66} 1310 ${H - 120}C1370 ${H - 190} 1470 ${H - 170} 1520 ${H - 110}C1560 ${H - 80} 1590 ${H - 78} ${W} ${H - 74}V${H}Z" fill="url(#b-pool)"/>`
  const skin = `<path d="M0 0H${W}V34C1500 30 1440 44 1400 90C1360 140 1280 132 1250 70C1220 34 1080 30 900 32C700 30 560 34 520 60C490 110 420 112 390 62C360 30 240 28 180 40C150 100 80 120 50 60C36 40 16 34 0 36Z" fill="url(#b-skin)"/>`

  return svgDoc({
    defs:
      `<linearGradient id="b-liquid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12062a"/><stop offset=".6" stop-color="#2a0a36"/><stop offset="1" stop-color="#5a1640"/></linearGradient>` +
      `<radialGradient id="b-bulb" cx=".5" cy="1" r=".75"><stop offset="0" stop-color="#ff7a3a" stop-opacity=".5"/><stop offset="1" stop-color="#ff7a3a" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="b-wax" cx=".4" cy=".34" r=".75"><stop offset="0" stop-color="#ffd98a"/><stop offset=".55" stop-color="#ff9a42"/><stop offset="1" stop-color="#f0522e"/></radialGradient>` +
      `<radialGradient id="b-halo"><stop offset=".45" stop-color="#ff4a9a" stop-opacity=".34"/><stop offset="1" stop-color="#ff4a9a" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="b-pool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd070"/><stop offset="1" stop-color="#ffb23e"/></linearGradient>` +
      `<linearGradient id="b-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4683a"/><stop offset="1" stop-color="#f08a52"/></linearGradient>` +
      `<linearGradient id="b-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#05020c" stop-opacity=".5"/><stop offset=".25" stop-color="#05020c" stop-opacity="0"/><stop offset=".75" stop-color="#05020c" stop-opacity="0"/><stop offset="1" stop-color="#05020c" stop-opacity=".5"/></linearGradient>`,
    css,
    body: `<rect width="${W}" height="${H}" fill="url(#b-liquid)"/><rect width="${W}" height="${H}" fill="url(#b-bulb)"/>` + blobs + pool + skin + `<rect width="${W}" height="${H}" fill="url(#b-glass)"/>`,
  })
}
