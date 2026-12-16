// Three four-cornered loops of light drifting in the dark, each leaving a fan of its own earlier
// shapes behind it, the way an idle monitor passed the time in the 1990s. This picture is the
// theme on its own wherever shaders do not play; where they do, tools/shaders/light-ribbons-live.ts
// bounces them round the screen live. Our own artwork, vector. Every change lands on the shared
// 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const PAIRS = [[[26, 217, 242], [128, 92, 255]], [[255, 92, 140], [255, 184, 56]], [[184, 242, 82], [26, 204, 168]]]
const bounce = (t) => Math.abs((t - Math.floor(t)) * 2 - 1)

export default function scene() {
  const rnd = rng(0x71b)
  const loops = PAIRS.map(([from, to], n) => {
    const seeds = Array.from({ length: 4 }, (_, c) => [0.026 + 0.017 * rnd(), 0.031 + 0.021 * rnd(), n * 0.31 + c * 0.13, n * 0.47 + c * 0.17])
    const shape = (t) => seeds.map(([fx, fy, px, py]) => `${f((0.05 + 0.9 * bounce(t * fx + px)) * W)} ${f((0.06 + 0.88 * bounce(t * fy + py)) * H)}`).join('L')
    let fan = ''
    const many = 34
    for (let i = 0; i < many; i++) {
      const t = 40 + i * 0.16, age = i / (many - 1), color = from.map((a, k) => Math.round(a + (to[k] - a) * age)).join(',')
      fan += `<path d="M${shape(t)}z" stroke="rgb(${color})" stroke-opacity="${f(0.06 + 0.6 * age * age)}"${i === many - 1 ? ' stroke-width="3"' : ''}/>`
    }
    const last = shape(40 + (many - 1) * 0.16)
    const secs = onTick(34 + n * 9)
    return `<g style="transform-origin:800px 500px;animation:lr-drift${n} ${secs}s steps(${secs * 10},end) infinite alternate"><path d="M${last}z" stroke="rgb(${to.join(',')})" stroke-opacity=".1" stroke-width="26"/><path d="M${last}z" stroke="rgb(${to.join(',')})" stroke-opacity=".16" stroke-width="11"/>${fan}</g>`
  }).join('')
  const drift = [[-40, 26, -7, 70, -34, 9], [52, 30, 8, -60, -22, -10], [-30, -36, 6, 46, 40, -8]]
  return svgDoc({
    defs: '<radialGradient id="lr-room" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#05060d"/><stop offset="1" stop-color="#020205"/></radialGradient>',
    css: drift.map(([x0, y0, a0, x1, y1, a1], n) => `@keyframes lr-drift${n}{from{transform:translate(${x0}px,${y0}px) rotate(${a0}deg)}to{transform:translate(${x1}px,${y1}px) rotate(${a1}deg)}}`).join(''),
    body: `<rect width="${W}" height="${H}" fill="url(#lr-room)"/><g fill="none" stroke-width="1.5" stroke-linejoin="round">${loops}</g>`,
  })
}
