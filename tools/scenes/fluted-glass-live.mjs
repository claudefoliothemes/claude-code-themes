// Fluted Glass Live's picture for wherever its shader (tools/shaders/fluted-glass-live.ts) does not
// play: the same ribbons of light, worked out the same way, seen through the same ribs. Each rib is
// two upright strips, one for each half of the lens, with its seam and its line of light on top. The
// light behind breathes in slow steps. Every change lands on the shared 0.1 s tick.
import { H, W, f, svgDoc } from './_lib.mjs'

const AT = 47, RIBS = 53, STOPS = 15
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
// What is behind the glass, as in the shader.
const lights = (x, y) => {
  const c = [0.012, 0.014, 0.034]
  for (let k = 0; k < 3; k++) {
    const t = AT * (0.05 + 0.012 * k) + k * 2.7
    const mid = 0.5 + (k - 1) * 0.3 + 0.2 * Math.sin(x * (1.7 + 0.35 * k) + t * 2.1 + k) + 0.11 * Math.sin(x * (3.4 - 0.5 * k) - t * 2.9 + 1.3 * k)
    const off = (y - mid) * (k === 1 ? -1 : 1), thick = 0.2 + 0.1 * Math.sin(x * 1.3 - t * 1.7 + k * 1.1)
    const lit = smooth(-0.018, 0.02, off) * Math.exp(-Math.max(off, 0) / thick), edge = Math.exp(-(off * off) / 0.0011)
    const hue = 0.5 + 0.5 * Math.sin(x * 1.15 + k * 1.9 + t * 1.3), deep = Math.min(1, Math.max(0, off / thick)), warm = smooth(0.5, 1, hue), cool = smooth(0.5, 0, hue)
    const tint = [mix(mix(mix(0.62, 1.15, warm), 0.03, cool), 0.16, deep), mix(mix(mix(0.1, 0.42, warm), 0.34, cool), 0.05, deep), mix(mix(mix(0.95, 0.16, warm), 1.25, cool), 0.75, deep)]
    tint.forEach((v, i) => { c[i] += (lit * v + edge * (0.06 + 0.7 * v)) * (0.86 + 0.14 * Math.sin(t * 3 + x)) })
  }
  return c
}
const hex = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')

export default function scene() {
  const wide = W / H, w = W / RIBS
  let defs = '', body = ''
  for (let n = 0; n < RIBS; n++) {
    const u = (n + 0.5) / RIBS, calm = 1 - 0.55 * smooth(0.24, 0.42, u) * smooth(0.89, 0.75, u)
    for (const s of [0, 1]) {
      const at = (u + ((s ? -1 : 1) * 0.95) / RIBS) * wide
      let stops = ''
      for (let i = 0; i < STOPS; i++) {
        const y = 1 - i / (STOPS - 1), c = lights(at, y + (s ? 0.006 : -0.006))
        stops += `<stop offset="${f(i / (STOPS - 1))}" stop-color="#${c.map((v) => hex((1 - Math.exp(-v * 1.12)) * calm)).join('')}"/>`
      }
      defs += `<linearGradient id="fg${n}${s ? 'b' : 'a'}" x2="0" y2="1">${stops}</linearGradient>`
      body += `<path d="M${f((n + s / 2) * w)} 0h${f(w / 2 + 0.4)}V${H}h-${f(w / 2 + 0.4)}z" fill="url(#fg${n}${s ? 'b' : 'a'})"/>`
    }
  }
  defs += `<linearGradient id="fgr"><stop offset="0" stop-color="#000" stop-opacity=".85"/><stop offset=".13" stop-color="#000" stop-opacity=".3"/><stop offset=".16" stop-color="#cfd8ff" stop-opacity=".2"/><stop offset=".2" stop-color="#000" stop-opacity=".12"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></linearGradient><pattern id="fgp" width="${f(w * 1000) / 1000}" height="${H}" patternUnits="userSpaceOnUse"><path d="M0 0h${f(w)}V${H}h-${f(w)}z" fill="url(#fgr)"/></pattern>`
  return svgDoc({
    defs,
    css: '@keyframes fg-breathe{0%,100%{opacity:1}50%{opacity:.78}}',
    body: `<rect width="${W}" height="${H}" fill="#04040b"/><g style="animation:fg-breathe 9.6s steps(32,end) infinite">${body}</g><rect width="${W}" height="${H}" fill="url(#fgp)"/>`,
  })
}
