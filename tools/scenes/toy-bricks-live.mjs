// Toy Bricks Live's picture for wherever its shader (tools/shaders/toy-bricks-live.ts) does not
// play: the same plate, stud for stud. Every run of studs of one color is a short line, studs in
// the shadow of taller ones are darkened, and a pattern draws each plate's seam and its round stud
// with a light side and a dark side. The sea's bands brighten in turn, the stars and the sun pulse,
// the lamp flickers, and the lighthouse beam goes round, all in steps. Every change lands on the
// shared 0.1 s tick.
import { H, W, f, onTick, svgDoc } from './_lib.mjs'
import { SEA, SHADE, SHAPES, STARS } from './_toy-bricks-shapes.mjs'

// A stud: fifty-two rows fill the height. The chat's middle is 928 across.
const STUD = H / 52
const SIZE = STUD.toFixed(4)
const across = (studs) => 928 + studs * STUD
const up = (studs) => H - studs * STUD

export default function scene() {
  const [[ground], ...rest] = SHAPES
  const lampX = f(across(28.5)), lampY = f(up(40.5))
  const sunX = f(across(-31)), sunY = f(up(21.5))
  // Runs are drawn in stud units, across from the chat's middle and up from the foot.
  const inStuds = `transform="translate(928 ${f(H - STUD / 2)}) scale(${SIZE} -${SIZE})" fill="none" stroke-width="1.03"`
  const sea = SEA.map((d, k) => `<path d="${d}" stroke="#fff" style="animation:tb-sea 6s steps(12,end) -${onTick(k * 1.5)}s infinite"/>`).join('')
  const stars = STARS.map((d, k) => `<path d="${d}" stroke="#fff" style="animation:tb-star ${onTick(2.4 + k * 0.8)}s steps(6,end) -${onTick(k * 0.7)}s infinite"/>`).join('')
  return svgDoc({
    defs:
      `<pattern id="tbStud" width="1" height="1" patternUnits="userSpaceOnUse" patternTransform="translate(928 ${H}) scale(${SIZE})">` +
      '<path d="M0 0H1M0 0V1" stroke="#000" stroke-opacity=".6" stroke-width=".07" fill="none"/>' +
      '<path d="M.86 .52A.345 .345 0 0 1 .52 .86" stroke="#000" stroke-opacity=".3" stroke-width=".09" fill="none"/>' +
      '<circle cx=".5" cy=".5" r=".3" fill="#fff" fill-opacity=".06"/>' +
      '<path d="M.2 .5A.3 .3 0 0 1 .5 .2" stroke="#fff" stroke-opacity=".42" stroke-width=".06" fill="none"/>' +
      '<path d="M.8 .5A.3 .3 0 0 1 .5 .8" stroke="#000" stroke-opacity=".42" stroke-width=".06" fill="none"/>' +
      '<circle cx=".42" cy=".4" r=".075" fill="#fff" fill-opacity=".4"/></pattern>' +
      '<radialGradient id="tbGlow"><stop offset="0" stop-color="#ffe08a" stop-opacity=".5"/><stop offset=".4" stop-color="#ffd060" stop-opacity=".16"/><stop offset="1" stop-color="#ffd060" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="tbBeam" x2="1" y2="0"><stop offset="0" stop-color="#ffeeb0" stop-opacity="0"/><stop offset=".42" stop-color="#ffeeb0" stop-opacity=".2"/><stop offset=".5" stop-color="#ffeeb0" stop-opacity="0"/><stop offset=".58" stop-color="#ffeeb0" stop-opacity=".2"/><stop offset="1" stop-color="#ffeeb0" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="tbCalm"><stop offset=".26" stop-color="#03060f" stop-opacity="0"/><stop offset=".41" stop-color="#03060f" stop-opacity=".72"/><stop offset=".76" stop-color="#03060f" stop-opacity=".72"/><stop offset=".9" stop-color="#03060f" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="tbEdge" r=".75"><stop offset=".4" stop-color="#03060f" stop-opacity="0"/><stop offset="1" stop-color="#03060f" stop-opacity=".5"/></radialGradient>',
    css:
      '@keyframes tb-sea{0%,100%{opacity:0}50%{opacity:.17}}@keyframes tb-star{0%,100%{opacity:.5}50%{opacity:0}}' +
      '@keyframes tb-lamp{0%,100%{opacity:1}40%{opacity:.6}70%{opacity:.85}}@keyframes tb-sun{0%,100%{opacity:.7}50%{opacity:.3}}' +
      '@keyframes tb-beam{to{transform:rotate(360deg)}}',
    body:
      `<rect width="${W}" height="${H}" fill="#${ground}"/>` +
      `<g ${inStuds}>${rest.map(([c, d]) => `<path d="${d}" stroke="#${c}"/>`).join('')}${sea}<path d="${SHADE}" stroke="#000" stroke-opacity=".3"/>${stars}</g>` +
      `<rect width="${W}" height="${H}" fill="url(#tbStud)"/>` +
      `<circle cx="${sunX}" cy="${sunY}" r="200" fill="url(#tbGlow)" style="animation:tb-sun 8s steps(16,end) infinite"/>` +
      `<g style="transform-origin:${lampX}px ${lampY}px;animation:tb-beam 15s steps(150,end) infinite"><path d="M${f(across(28.5) - 620)} ${f(up(40.5) - 46)}L${lampX} ${lampY}L${f(across(28.5) - 620)} ${f(up(40.5) + 46)}zM${f(across(28.5) + 620)} ${f(up(40.5) - 46)}L${lampX} ${lampY}L${f(across(28.5) + 620)} ${f(up(40.5) + 46)}z" fill="url(#tbBeam)"/></g>` +
      `<circle cx="${lampX}" cy="${lampY}" r="120" fill="url(#tbGlow)" style="animation:tb-lamp 1.6s steps(8,end) infinite"/>` +
      `<rect width="${W}" height="${H}" fill="url(#tbEdge)"/><rect width="${W}" height="${H}" fill="url(#tbCalm)"/>`,
  })
}
