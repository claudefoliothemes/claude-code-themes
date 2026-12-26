// Black Hole Live's picture for wherever its shader (tools/shaders/black-hole-live.ts) does not
// play: the same hole from the same measures. The disk is drawn flat in its own plane and laid
// over at the shader's angle, so the code can be real text set along the same spirals. The far
// side's light bent over the top of the hole is drawn as arcs. The stars twinkle and the ring of
// light breathes, in steps on the shared 0.1 s tick; the code stays still.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

// As in the shader: where the hole is, how many points one hole radius is, how far the view
// rises above the disk, how the disk leans, and the pitch of the code's spiral.
const CX = 0.895 * W
const CY = (1 - 0.6) * H
const UNIT = 0.044 * H
const RISE = 0.5878
const LEAN = 12
const PITCH = 0.839
const INKS = ['#b8d1ff', '#4dd1ff', '#66ff9e', '#bd8cff', '#ffbd5c']
// Words the lines are made of. No marks an SVG would trip on.
const WORDS = ['const', 'let', 'return', 'if', 'else', 'for', 'await', 'fn', 'x', 'i', 'n', 'rows', 'map', 'done', 'next', 'push', 'load', 'null', 'true', 'self', 'id', 'key', 'run', 'err', 'ok', '=', '==', '+=', '=', '(', ')', '()', '{', '}', '[i]', '[]', ';', ':', '.', '0', '1', '2', '7', '!', '#', '_', '$', '+', '-']

export default function scene() {
  const rnd = rng(0xb1ac)
  const pick = (list) => list[Math.floor(rnd() * list.length)]

  // A line of code: words with a space between, cut to length.
  const write = (chars) => {
    let s = ''
    while (s.length < chars) s += pick(WORDS) + (rnd() < 0.75 ? ' ' : '') + (rnd() < 0.12 ? '   ' : '')
    return s.slice(0, chars)
  }
  // The code: each spiral is cut into stretches, nearer ones set smaller, and the nearest warm.
  const RINGS = [50, 34, 23, 15.5, 10.5, 7.4]
  const ARMS = 46
  let paths = ''
  let texts = ''
  let n = 0
  for (let arm = 0; arm < ARMS; arm++) {
    const start = (arm / ARMS) * Math.PI * 2 + rnd() * 0.05
    for (let k = 0; k < RINGS.length - 1; k++) {
      if (rnd() < 0.3) continue
      const far = RINGS[k] - rnd() * (RINGS[k] - RINGS[k + 1]) * 0.35
      const near = RINGS[k + 1] + rnd() * (RINGS[k] - RINGS[k + 1]) * 0.25
      let d = ''
      let length = 0
      let last = null
      for (let i = 0; i <= 6; i++) {
        const out = far * Math.pow(near / far, i / 6)
        const turn = start - PITCH * Math.log(out)
        const x = out * Math.cos(turn)
        const y = -out * Math.sin(turn)
        if (last) length += Math.hypot(x - last[0], y - last[1])
        last = [x, y]
        d += `${i ? 'L' : 'M'}${f(x)} ${f(y)}`
      }
      // Off the picture altogether: not worth its characters.
      const [mx, my] = last
      const lean = (LEAN * Math.PI) / 180
      const px = CX + (mx * Math.cos(lean) + my * RISE * Math.sin(lean)) * UNIT
      const py = CY + (my * RISE * Math.cos(lean) - mx * Math.sin(lean)) * UNIT
      if (px < -260 || px > W + 260 || py < -260 || py > H + 260) continue
      const mid = Math.sqrt(far * near)
      const size = f(mid * 0.027)
      const hot = k >= 3 ? (k === 4 ? 1 : 0.5) : 0
      const fill = hot === 1 ? '#ffb45c' : hot ? '#ffcf8a' : pick(INKS)
      const see = f((k === 0 ? 0.3 : 0.56) + hot * 0.3)
      paths += `<path id="bh${n}" d="${d}"/>`
      texts += `<text font-size="${size}" fill="${fill}" fill-opacity="${see}"><textPath href="#bh${n}">${write(Math.floor(length / (size * 0.6)))}</textPath></text>`
      n++
    }
  }
  // Closer still the code is only streaks.
  let streaks = ''
  for (let arm = 0; arm < 30; arm++) {
    const start = (arm / 30) * Math.PI * 2
    const far = 7.4 - rnd() * 1.2
    const near = 3.9 + rnd() * 1.4
    let d = ''
    for (let i = 0; i <= 5; i++) {
      const out = far * Math.pow(near / far, i / 5)
      const turn = start - PITCH * Math.log(out)
      d += `${i ? 'L' : 'M'}${f(out * Math.cos(turn))} ${f(-out * Math.sin(turn))}`
    }
    streaks += `<path d="${d}" stroke-dasharray="${f(0.3 + rnd() * 0.5)} ${f(0.2 + rnd() * 0.4)}"/>`
  }

  let stars = ''
  for (let i = 0; i < 150; i++) {
    const x = rnd() * W
    const y = rnd() * H
    const big = rnd()
    const twinkle = i % 6 === 0 ? ` style="animation:bh-star ${onTick(2.4 + rnd() * 3)}s steps(8,end) -${onTick(rnd() * 4)}s infinite"` : ''
    stars += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.7 + big * big * 1.9)}" fill="${big > 0.85 ? '#ffe9c9' : '#dfe8ff'}" opacity="${f(0.3 + big * 0.6)}"${twinkle}/>`
  }

  const plane = `translate(${f(CX)} ${f(CY)}) rotate(${-LEAN}) scale(${f(UNIT)} ${f(UNIT * RISE)})`
  const upright = `translate(${f(CX)} ${f(CY)}) rotate(${-LEAN})`
  const gas = `<circle r="15" fill="url(#bhGas)"/><circle r="15" fill="url(#bhShade)"/><g fill="none" filter="url(#bhBlur)"><path d="M0 -4.1A4.1 4.1 0 0 0 0 4.1" stroke="#ffe9c0" stroke-width="1.3" opacity=".75"/><path d="M0 -6.4A6.4 6.4 0 0 0 0 6.4" stroke="#ffc878" stroke-width="2" opacity=".5"/><circle r="5.2" stroke="#ffd9a0" stroke-width=".5" opacity=".35"/><circle r="8" stroke="#f0a050" stroke-width=".6" opacity=".22"/></g>`
  return svgDoc({
    defs:
      `<radialGradient id="bhGas"><stop offset=".2" stop-color="#fff3d6" stop-opacity="0"/><stop offset=".215" stop-color="#fff3d6" stop-opacity=".95"/><stop offset=".3" stop-color="#ffc46b" stop-opacity=".8"/><stop offset=".5" stop-color="#e8792a" stop-opacity=".42"/><stop offset=".76" stop-color="#8a3410" stop-opacity=".18"/><stop offset="1" stop-color="#8a3410" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="bhShade"><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></linearGradient>` +
      `<filter id="bhBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation=".28"/></filter>` +
      `<linearGradient id="bhOver" gradientUnits="userSpaceOnUse" x1="-230" y1="0" x2="230" y2="0"><stop offset="0" stop-color="#ffd58f" stop-opacity=".85"/><stop offset=".5" stop-color="#f09a45" stop-opacity=".6"/><stop offset="1" stop-color="#b85a1c" stop-opacity=".3"/></linearGradient>` +
      `<radialGradient id="bhHalo"><stop offset="0" stop-color="#ff9a3c" stop-opacity=".3"/><stop offset=".45" stop-color="#c85a14" stop-opacity=".12"/><stop offset="1" stop-color="#c85a14" stop-opacity="0"/></radialGradient>` +
      `<filter id="bhSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>` +
      `<clipPath id="bhNear"><rect x="-16" y="0" width="32" height="16"/></clipPath><clipPath id="bhFar"><rect x="-16" y="-16" width="32" height="16"/></clipPath>` +
      `<linearGradient id="bhCalm"><stop offset=".1" stop-color="#000" stop-opacity=".4"/><stop offset=".2" stop-color="#000" stop-opacity="0"/><stop offset=".26" stop-color="#000" stop-opacity="0"/><stop offset=".41" stop-color="#000" stop-opacity=".6"/><stop offset=".72" stop-color="#000" stop-opacity=".6"/><stop offset=".84" stop-color="#000" stop-opacity="0"/></linearGradient>` +
      paths,
    css: '@keyframes bh-star{0%,100%{opacity:.9}50%{opacity:.25}}@keyframes bh-ring{0%,100%{opacity:.95}50%{opacity:.6}}',
    body:
      `<rect width="${W}" height="${H}" fill="#020308"/>${stars}` +
      `<circle cx="${f(CX)}" cy="${f(CY)}" r="520" fill="url(#bhHalo)"/>` +
      `<g transform="${plane}"><g clip-path="url(#bhFar)">${gas}</g></g>` +
      `<g transform="${upright}" fill="none"><g filter="url(#bhSoft)"><path d="M-212 14A212 196 0 0 1 212 14" stroke="url(#bhOver)" stroke-width="62"/></g><path d="M-131 8A131 127 0 0 1 131 8" stroke="#fff0c8" stroke-width="9" opacity=".8"/></g>` +
      `<circle cx="${f(CX)}" cy="${f(CY)}" r="${f(UNIT * 2.6)}" fill="#000"/>` +
      `<g transform="${upright}" fill="none"><path d="M-124 6A124 121 0 0 0 124 6" stroke="#ffd9a0" stroke-width="5" opacity=".55"/></g>` +
      `<circle cx="${f(CX)}" cy="${f(CY)}" r="${f(UNIT * 2.66)}" fill="none" stroke="#ffe7b8" stroke-width="2.4" style="animation:bh-ring ${onTick(4)}s steps(10,end) infinite"/>` +
      `<g transform="${plane}"><g clip-path="url(#bhNear)">${gas}</g><g fill="none" stroke="#ffc070" stroke-width=".07" stroke-opacity=".75">${streaks}</g><g font-family="ui-monospace,Menlo,Consolas,monospace">${texts}</g></g>` +
      `<rect width="${W}" height="${H}" fill="url(#bhCalm)"/>`,
  })
}
