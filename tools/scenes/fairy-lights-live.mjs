// Strings of warm lights out of focus: soft discs of gold and amber, a few rose and pale blue,
// with two strings of small sharp bulbs hanging across. This picture is the theme on its own
// wherever shaders do not play; where they do, tools/shaders/fairy-lights-live.ts drifts the
// lights live and pulls them into focus near the pointer.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

export default function scene() {
  const rnd = rng(0xfa127)
  const groups = ['', '', '']
  for (let i = 0; i < 90; i++) {
    const kind = rnd(), r = 16 + rnd() * rnd() * 70
    const fill = kind > 0.86 ? 'rose' : kind < 0.1 ? 'blue' : 'gold'
    groups[i % 3] += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H)}" r="${f(r)}" fill="url(#l-${fill})" fill-opacity="${f(0.25 + rnd() * 0.45)}"/>`
  }
  const string = (y, sag, spans, shift) => {
    const span = W / spans
    let wire = `M${f(-shift)} ${y}`, bulbs = ''
    for (let s = 0; s <= spans; s++) {
      const x0 = s * span - shift
      wire += `Q${f(x0 + span / 2)} ${y + sag * 2} ${f(x0 + span)} ${y}`
      for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6; bulbs += `<circle cx="${f(x0 + t * span)}" cy="${f(y + sag * 4 * t * (1 - t) + 7)}" r="28" fill="url(#l-bulb)"/><circle cx="${f(x0 + t * span)}" cy="${f(y + sag * 4 * t * (1 - t) + 7)}" r="4.5" fill="#fff3d6"/>` }
    }
    return `<path d="${wire}" fill="none" stroke="#050404" stroke-width="2"/>${bulbs}`
  }
  const gradient = (id, core, rim) => `<radialGradient id="l-${id}"><stop offset="0" stop-color="${core}" stop-opacity=".55"/><stop offset=".82" stop-color="${core}" stop-opacity=".6"/><stop offset=".92" stop-color="${rim}" stop-opacity=".95"/><stop offset="1" stop-color="${rim}" stop-opacity="0"/></radialGradient>`
  return svgDoc({
    defs:
      gradient('gold', '#c98a2b', '#ffc65c') + gradient('rose', '#b5486a', '#ff8fb0') + gradient('blue', '#4a78b0', '#9cc8ff') +
      `<radialGradient id="l-bulb"><stop offset="0" stop-color="#ffd58a" stop-opacity=".7"/><stop offset="1" stop-color="#ffb65c" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="l-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0705"/><stop offset="1" stop-color="#1a0d07"/></linearGradient>`,
    css: `@keyframes l-glim{0%{opacity:.55}100%{opacity:1}}@keyframes l-drift{0%{transform:translateX(0)}100%{transform:translateX(40px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#l-room)"/>` +
      `<g style="animation:l-drift 60s steps(600,end) infinite alternate">` +
      groups.map((g, i) => `<g style="animation:l-glim ${3 + i * 1.3}s steps(${Math.round((3 + i * 1.3) * 10)},end) -${i}s infinite alternate">${g}</g>`).join('') + `</g>` +
      string(140, 58, 2.4, 0) + string(840, 36, 3.1, 170),
  })
}
