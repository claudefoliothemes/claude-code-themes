// Voxel Island Live's picture for wherever its shader (tools/shaders/voxel-island-live.ts) does not
// play: the same cubes as flat triangles (./_voxel-island-shapes.mjs, read from the shader's own
// blocks), over the same dusk sky. The two near islands bob, the windows and the lantern flicker,
// foam runs down the waterfall, mist rises under it, stars blink, and fireflies climb, all in
// steps. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'
import { LEFT, REST, RIGHT } from './_voxel-island-shapes.mjs'

// From the shader's own measures (across from the chat's middle, and up, in window heights) to points.
const X = (x) => 928 + x * 1000
const Y = (y) => 1000 - y * 1000

// One path a color; a hairline of the same color closes the seams between neighbors.
const cubes = (list) => list.map(([c, d]) => `<path d="${d}" fill="${c}" stroke="${c}"/>`).join('')

export default function scene() {
  const rnd = rng(0x70e1)
  let stars = ''
  for (let i = 0; i < 70; i++) {
    const secs = onTick(1.6 + rnd() * 3.4)
    stars += `<rect x="${f(rnd() * W)}" y="${f(rnd() * 660)}" width="3" height="3" style="animation:vi-t ${secs}s steps(4,end) -${onTick(rnd() * secs)}s infinite"/>`
  }
  let flies = ''
  for (let i = 0; i < 18; i++) {
    const side = i % 3
    const x = side === 0 ? 180 + rnd() * 400 : side === 1 ? 1290 + rnd() * 300 : rnd() * W
    const y = side === 2 ? 760 + rnd() * 200 : 300 + rnd() * 420
    const secs = onTick(5 + rnd() * 5)
    flies += `<rect x="${f(x)}" y="${f(y)}" width="5" height="5" style="animation:vi-f ${secs}s steps(${Math.round(secs * 2)},end) -${onTick(rnd() * secs)}s infinite"/>`
  }
  // Light round the two windows and the lantern, as the shader places them.
  const glows = [[-0.5087, 0.5845, 46], [-0.5988, 0.5975, 46], [-0.61, 0.565, 90]]
    .map(([x, y, r], i) => `<circle cx="${f(X(x))}" cy="${f(Y(y))}" r="${r}" fill="url(#viG)" style="animation:vi-g ${onTick(0.9 + i * 0.4)}s steps(4,end) infinite"/>`)
    .join('')
  // The waterfall: bands of foam that slide down it, and three squares of mist under it.
  const fallX = X(0.5875), fallTop = Y(0.459), fallLong = 130
  let foam = ''
  for (let i = 0; i < 4; i++) foam += `<rect x="${f(fallX)}" y="${f(fallTop - 8)}" width="45" height="7" style="animation:vi-w 1.6s steps(16,end) -${onTick(i * 0.4)}s infinite"/>`
  let mist = ''
  for (let i = 0; i < 3; i++) mist += `<rect x="${f(X(0.61) - 14 + (i - 1) * 17)}" y="${f(Y(0.318) - 14)}" width="28" height="28" style="animation:vi-m 4.2s steps(14,end) -${onTick(i * 1.4)}s infinite"/>`

  return svgDoc({
    defs:
      '<linearGradient id="viK" x2="0" y2="1"><stop offset="0" stop-color="#07071a"/><stop offset=".45" stop-color="#150c2c"/><stop offset=".73" stop-color="#3c1438"/><stop offset=".9" stop-color="#22102e"/><stop offset="1" stop-color="#1b0e2c"/></linearGradient>' +
      '<radialGradient id="viG"><stop offset="0" stop-color="#ffd27a" stop-opacity=".5"/><stop offset=".4" stop-color="#ffb24a" stop-opacity=".16"/><stop offset="1" stop-color="#ffb24a" stop-opacity="0"/></radialGradient>' +
      `<clipPath id="viW"><rect x="${f(fallX)}" y="${f(fallTop)}" width="45" height="${fallLong}"/></clipPath>` +
      '<linearGradient id="viCalm"><stop offset=".26" stop-color="#05040c" stop-opacity="0"/><stop offset=".41" stop-color="#05040c" stop-opacity=".6"/><stop offset=".76" stop-color="#05040c" stop-opacity=".6"/><stop offset=".9" stop-color="#05040c" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="viEdge" r=".75"><stop offset=".45" stop-color="#05040c" stop-opacity="0"/><stop offset="1" stop-color="#05040c" stop-opacity=".45"/></radialGradient>',
    css:
      '@keyframes vi-t{0%,100%{opacity:.9}50%{opacity:.2}}' +
      '@keyframes vi-f{0%{opacity:0;transform:translateY(0)}20%{opacity:.95}80%{opacity:.7}100%{opacity:0;transform:translateY(-70px)}}' +
      '@keyframes vi-g{0%,100%{opacity:1}40%{opacity:.7}70%{opacity:.9}}' +
      `@keyframes vi-w{from{transform:translateY(0)}to{transform:translateY(${fallLong + 12}px)}}` +
      '@keyframes vi-m{0%{opacity:.34;transform:translateY(0)}100%{opacity:0;transform:translateY(-46px)}}' +
      '@keyframes vi-b{from{transform:translateY(-9px)}to{transform:translateY(9px)}}',
    body:
      `<rect width="${W}" height="${H}" fill="url(#viK)"/>` +
      `<g fill="#c2c8ff">${stars}</g>` +
      `<g stroke-width=".7" stroke-linejoin="round">${cubes(REST)}` +
      `<g style="animation:vi-b 4s steps(8,end) infinite alternate">${cubes(LEFT)}${glows}</g>` +
      `<g style="animation:vi-b 4.8s steps(8,end) -1.2s infinite alternate">${cubes(RIGHT)}<g clip-path="url(#viW)" fill="#ffffff" fill-opacity=".34" stroke="none">${foam}</g><g fill="#e6ecff" stroke="none">${mist}</g></g></g>` +
      `<g fill="#ffe27a">${flies}</g>` +
      `<rect width="${W}" height="${H}" fill="url(#viEdge)"/><rect width="${W}" height="${H}" fill="url(#viCalm)"/>`,
  })
}
