// An astronaut sits on the moon and watches the Earth, drawn like a 16-bit console scene: clouds
// drift across the blue planet, city lights dot its night side, stars sparkle along the Milky Way,
// a satellite crosses, a shooting star falls, the lander's beacon blinks beside a flag, a little
// rover trundles across the plain, and now and then the astronaut waves.
// Original art on a 320 x 200 grid of 5-unit pixels. Every change lands on the shared 0.1 s tick.
import { H, W, rng, svgDoc } from './_lib.mjs'
import { COLS, FRAME_CSS, P, ROWS, bands, canvas, frames, hash, layer, mix, ramp, sprite } from './_bit16.mjs'

const MOON = ['#d4d8e2', '#aab0c0', '#80869a', '#5a5f74', '#3c4054', '#262a3c']

export default function scene() {
  const rnd = rng(0xea27)
  const { px, V, finish } = canvas()
  const skyAt = ramp(['#03040a', '#060814', '#0a0e20', '#0e142c'], 0, 150, 5)
  const sky = bands(0, ROWS, skyAt)

  // Stars in three brightnesses, denser along a diagonal Milky Way, some sparkling.
  const sparkle = [0, 1].map(() => layer())
  for (let i = 0; i < 260; i++) {
    let x = Math.floor(rnd() * COLS), y = Math.floor(rnd() * 146)
    if (i % 3 === 0) { x = Math.floor(rnd() * COLS); y = Math.round(118 - x * 0.34 + (rnd() - 0.5) * 34) }
    if (y < 0 || y > 146) continue
    px.set(x, y, mix(skyAt(y), i % 11 === 0 ? '#ffd8b0' : i % 7 === 0 ? '#b0d0ff' : '#ffffff', [0.3, 0.5, 0.85][i % 3]))
    if (i % 17 === 0) { const g = sparkle[i % 2], s = mix(skyAt(y), '#ffffff', 0.5); g.set(x, y, '#ffffff'); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.set(x + dx, y + dy, s) }
  }

  // The Earth: a lit sphere with oceans, land, ice caps, and city lights on the night side.
  const EX = 216, EY = 62, ER = 37, L = [-0.56, -0.58, 0.59]
  const land = (lon, lat) => Math.sin(lon * 3.1 + Math.sin(lat * 2.6) * 1.8) + Math.sin(lat * 4.4 + Math.sin(lon * 2.2) * 2) + Math.sin((lon + lat) * 1.7)
  const cloudy = (lon, lat) => Math.sin(lon * 2.3 + Math.sin(lat * 5.1) * 1.4) + Math.sin(lat * 7.3 + lon * 0.9) + Math.sin(lon * 5.2 - lat * 1.3) * 0.6
  const sphere = (fn) => { for (let y = -ER; y <= ER; y++) for (let x = -ER; x <= ER; x++) { const d2 = x * x + y * y; if (d2 > ER * ER) continue; const nx = x / ER, ny = y / ER, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); const light = nx * L[0] + ny * L[1] + nz * L[2]; fn(x, y, Math.atan2(nx, nz) + 0.6, Math.asin(ny), light > 0.5 ? 0 : light > 0.22 ? 1 : light > 0 ? 2 : 3, d2) } }
  sphere((x, y, lon, lat, lvl, d2) => {
    const isLand = land(lon, lat) > 0.6, ice = Math.abs(lat) > 1.12 + Math.sin(lon * 4) * 0.06
    let c = ice ? ['#ffffff', '#dfe8f4', '#a4b4cc', '#141c2c'][lvl] : isLand ? ['#74c878', '#4c9c5a', '#2c6644', '#0b1620'][lvl] : ['#4694e8', '#2c70c8', '#1c4c96', '#081226'][lvl]
    if (isLand && !ice && lvl < 3 && land(lon * 1.9, lat * 2.3) > 0.9) c = ['#c8b878', '#a08e58', '#6a6040', '#0b1620'][lvl]
    if (lvl === 3 && isLand && !ice && hash(x * 13 + y * 7) > 0.8) c = '#ffd070'
    if (d2 > (ER - 1.5) ** 2 && lvl < 3) c = mix(c, '#a8dcff', 0.5)
    px.set(EX + x, EY + y, c)
  })
  for (let a = 0; a < 360; a++) { const x = Math.round(Math.cos((a * Math.PI) / 180) * (ER + 1)), y = Math.round(Math.sin((a * Math.PI) / 180) * (ER + 1)); if (x * L[0] + y * L[1] > -6) px.set(EX + x, EY + y, mix(skyAt(EY + y), '#7ac0ff', 0.55)) }
  const clouds = [0, 1, 2, 3].map((k) => { const g = layer(); sphere((x, y, lon, lat, lvl) => { if (lvl < 3 && cloudy(lon - k * 0.09, lat) > 1.05) g.set(EX + x, EY + y, ['#ffffff', '#e2eaf6', '#a6b6d0'][lvl]) }); return g })

  // The lunar surface: far hills, a rolling plain with craters, and a near ridge.
  const hz = (x) => 142 + Math.round(((x - 150) / 160) ** 2 * 5 + Math.sin(x / 23) * 1.5)
  for (let x = 0; x < COLS; x++) { const hill = hz(x) - Math.max(0, Math.round(7 * Math.sin((x - 40) / 30) * Math.sin(x / 71))); for (let y = hill; y < hz(x); y++) px.set(x, y, y === hill ? MOON[1] : MOON[3]); for (let y = hz(x); y < 156; y++) px.set(x, y, y === hz(x) ? MOON[0] : y < hz(x) + 3 ? MOON[1] : MOON[2]) }
  for (let y = 156; y < ROWS; y += 2) V(0, y, COLS, 2, mix(MOON[2], MOON[4], Math.min(1, Math.round(((y - 156) / 44) * 6) / 6)))
  for (let i = 0; i < 420; i++) { const x = Math.floor(rnd() * COLS), y = 148 + Math.floor(rnd() * 52); if (y > hz(x) + 2) px.set(x, y, rnd() < 0.5 ? MOON[1] : MOON[4]) }
  const crater = (cx, cy, rx) => { const ry = Math.max(1, Math.round(rx * 0.32)); for (let y = -ry - 1; y <= ry + 1; y++) for (let x = -rx - 1; x <= rx + 1; x++) { const d = (x / rx) ** 2 + (y / ry) ** 2; if (d > 1.5) continue; px.set(cx + x, cy + y, d > 1 ? (y > 0 || x > 0 ? MOON[0] : MOON[3]) : y < 0 ? MOON[5] : x < -rx * 0.3 ? MOON[4] : MOON[3]) } }
  for (const [x, y, r] of [[40, 172, 14], [150, 184, 20], [232, 176, 10], [290, 190, 16], [96, 160, 6], [192, 158, 7], [14, 190, 9], [270, 160, 5], [128, 166, 4], [70, 194, 6]]) crater(x, y, r)
  for (const [x, y, w] of [[60, 186, 5], [204, 192, 6], [118, 178, 3], [252, 186, 4], [300, 170, 4]]) { px.rect(x, y - 2, w, 3, MOON[1]); px.rect(x, y - 2, 2, 1, MOON[0]); px.rect(x + w - 1, y - 1, 1, 2, MOON[4]); px.rect(x + 1, y + 1, w + 2, 1, MOON[5]) }

  // The lander with gold foil, legs, a dish, and a blinking beacon; a flag; footprints.
  const LX = 262, LB = 158
  for (const [x0, x1] of [[LX - 14, LX - 7], [LX + 14, LX + 7]]) { for (let i = 0; i <= 12; i++) px.set(Math.round(x0 + ((x1 - x0) * i) / 12), LB - i, '#9aa0b0'); px.rect(x0 - 2, LB, 5, 1, '#c8ccd6') }
  px.rect(LX - 9, LB - 14, 19, 9, '#c8922a'); for (let y = 0; y < 9; y++) for (let x = 0; x < 19; x++) if ((x * 3 + y * 5) % 7 === 0) px.set(LX - 9 + x, LB - 14 + y, '#f0c860'); px.rect(LX - 9, LB - 14, 19, 1, '#ffe08a'); px.rect(LX + 6, LB - 13, 4, 8, '#8a6418')
  px.rect(LX - 2, LB - 5, 5, 3, '#3a3e4c'); px.rect(LX - 1, LB - 2, 3, 2, '#5a5f74')
  px.rect(LX - 7, LB - 24, 15, 10, '#b4bac8'); px.rect(LX - 7, LB - 24, 15, 1, '#e4e8f0'); px.rect(LX + 5, LB - 23, 3, 9, '#7c8296'); px.rect(LX - 4, LB - 21, 4, 4, '#1a2438'); px.set(LX - 4, LB - 21, '#6aa8e0'); px.rect(LX + 1, LB - 20, 3, 5, '#8a909f')
  px.rect(LX - 5, LB - 27, 1, 3, '#9aa0b0'); px.rect(LX - 8, LB - 30, 7, 1, '#e4e8f0'); px.rect(LX - 7, LB - 29, 5, 1, '#b4bac8'); px.set(LX - 5, LB - 28, '#b4bac8'); px.rect(LX + 4, LB - 30, 1, 6, '#9aa0b0')
  const beacon = [0, 1].map((k) => { const g = layer(); if (!k) { g.set(LX + 4, LB - 31, '#ff4a5a'); g.set(LX + 3, LB - 31, '#a83a4a'); g.set(LX + 5, LB - 31, '#a83a4a') } return g })
  const FX = 226
  px.rect(FX, 138, 1, 20, '#c8ccd6'); px.rect(FX + 1, 138, 10, 6, '#f2f4f8'); px.rect(FX + 1, 138, 10, 1, '#ffffff'); px.rect(FX + 1, 143, 10, 1, '#c0c6d4'); px.rect(FX + 4, 140, 3, 2, '#4a8ae0'); px.set(FX + 8, 141, '#e0483a')
  for (let i = 0; i < 16; i++) { const x = 244 - i * 8, y = 160 + Math.round(i * 0.5) + (i % 2); if (x > 120) { px.rect(x, y, 2, 1, MOON[5]); px.rect(x + 3, y + 1, 2, 1, MOON[5]) } }

  // The astronaut on a rock, seen from behind, looking up at the Earth.
  const AX = 100, AY = 138
  px.rect(AX - 6, AY + 21, 32, 6, MOON[2]); px.rect(AX - 4, AY + 20, 28, 1, MOON[0]); px.rect(AX - 6, AY + 21, 3, 6, MOON[1]); px.rect(AX + 20, AY + 22, 6, 5, MOON[4]); px.rect(AX - 8, AY + 27, 38, 1, MOON[5])
  sprite(px, AX, AY, [
    '......hhhhhh......',
    '.....hHHHHhhh.....',
    '....hHHhhhhhhe....',
    '....hHhhhhhhhev...',
    '....hhhhhhhhevv...',
    '....hhhhhhheevv...',
    '.....hhhhheev.....',
    '..wwssbbbbbbssww..',
    '.wWwsbBBBBBBbswse.',
    '.wWwsbBllBllbswse.',
    '.wWwsbBBBBBBbswse.',
    '.wrrsbbddddbbsrre.',
    '.wWwsbbdkkdbbswse.',
    '.wWwsbbddddbbswse.',
    '.wWwsbBBBBBBbswse.',
    '..wwsbbggggbbsws..',
    '..wWwsbbbbbbswse..',
    '..wWwsssssssswse..',
    '.gwWwwwwwwwwwwseg.',
    '.ggwwwwwwwwwwwegg.',
    '..eewwwweewwwwee..',
  ], { h: '#dfe4ee', H: '#ffffff', e: '#98a0b2', v: '#e8b84a', w: '#e6e9f0', W: '#ffffff', s: '#a8b0c0', b: '#c4cad6', B: '#dde2ea', l: '#7ac0ff', d: '#687086', k: '#ff9a4a', r: '#e0483a', g: '#565c70' })
  // Now and then one arm lifts in a wave.
  const wave = [0, 1, 2, 3].map((k) => { const g = layer(); if (k === 2 || k === 3) { const up = k === 2 ? 0 : 1; for (let i = 0; i < 7; i++) { g.set(AX + 17 + Math.round(i * 0.5) + up, AY + 8 - i, '#e6e9f0'); g.set(AX + 18 + Math.round(i * 0.5) + up, AY + 8 - i, '#98a0b2') } g.rect(AX + 20 + up, AY, 3, 2, '#565c70') } return g })

  // A rover crossing the far plain, a satellite, and a shooting star.
  const rover = layer(); rover.rect(4, 150, 8, 2, '#c8ccd6'); rover.rect(5, 148, 4, 2, '#e8b84a'); rover.rect(10, 146, 1, 4, '#9aa0b0'); rover.rect(9, 145, 3, 1, '#e4e8f0'); for (const x of [4, 7, 10]) { rover.rect(x, 152, 2, 2, '#2a2e3c'); rover.set(x, 152, '#5a5f74') } rover.set(12, 150, '#ff4a5a')
  const sat = layer(); sat.rect(8, 30, 3, 2, '#d4d8e2'); sat.rect(3, 30, 4, 2, '#3a6ac8'); sat.rect(12, 30, 4, 2, '#3a6ac8'); sat.set(9, 29, '#ffffff')

  return svgDoc({
    defs: `<radialGradient id="atmo"><stop offset=".72" stop-color="#5aa8ff" stop-opacity="0"/><stop offset=".8" stop-color="#5aa8ff" stop-opacity=".3"/><stop offset="1" stop-color="#5aa8ff" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="milky" gradientUnits="userSpaceOnUse" x1="690" y1="150" x2="910" y2="670"><stop offset="0" stop-color="#6a5a9a" stop-opacity="0"/><stop offset=".5" stop-color="#7a66a8" stop-opacity=".22"/><stop offset="1" stop-color="#6a5a9a" stop-opacity="0"/></linearGradient>` +
      `<radialGradient id="shine"><stop offset="0" stop-color="#9ac8ff" stop-opacity=".18"/><stop offset="1" stop-color="#9ac8ff" stop-opacity="0"/></radialGradient>`,
    css: FRAME_CSS + `@keyframes rover{0%{transform:translate(-100px,0)}100%{transform:translate(1700px,0)}}@keyframes sat{0%{transform:translate(-100px,0)}100%{transform:translate(1700px,-150px)}}@keyframes shoot{0%{opacity:0}96%{opacity:1}}`,
    body:
      sky + `<rect width="${W}" height="${150 * P}" fill="url(#milky)"/>` +
      `<circle cx="${EX * P}" cy="${EY * P}" r="${(ER + 12) * P}" fill="url(#atmo)"/>` +
      `<g style="animation:sat 120s steps(600,end) -40s infinite">${sat.svg(P)}</g>` +
      `<g style="animation:shoot 10s steps(1,end) -3s infinite"><path d="M420 120L520 170" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/><path d="M380 100L520 170" stroke="#9ac8ff" stroke-width="7" stroke-opacity=".25" stroke-linecap="round"/></g>` +
      frames(sparkle, 2.4) + finish() + frames(clouds, 12.8) + frames(beacon, 1.6) +
      `<g style="animation:rover 150s steps(750,end) -60s infinite">${rover.svg(P)}</g>` +
      frames(wave, 6.4) +
      `<ellipse cx="${EX * P}" cy="${180 * P}" rx="700" ry="150" fill="url(#shine)"/>`,
  })
}
