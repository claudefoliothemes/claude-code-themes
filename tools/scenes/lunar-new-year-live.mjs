// Lunar New Year Live's picture for wherever its shader (tools/shaders/lunar-new-year-live.ts) does not
// play: the same sheets of red and gold paper, drawn as plain shapes from the same measures, each
// with a soft shadow on the one behind. The lanterns swing and flicker, and gold confetti blinks,
// in steps. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

// From the shader's own measures (across from the chat's middle, and up, in window heights) to points.
const X = (x) => 928 + x * 1000
const Y = (y) => 1000 - y * 1000
const n = (v) => +v.toFixed(3)
const GOLD = '#e9ae45'
const DARK = '#12020a'
const LANTERNS = [[-0.63, 0.17, 0.05, 2.6], [-0.455, 0.27, 0.042, 3.4], [-0.8, 0.235, 0.04, 3]]
const BLOSSOMS = [[0.64, 0.892, 0.025, 0.2], [0.586, 0.862, 0.02, 0.9], [0.536, 0.85, 0.027, 0.5], [0.49, 0.868, 0.021, 1.1], [0.452, 0.882, 0.018, 0.1], [0.512, 0.798, 0.021, 0.7], [0.61, 0.925, 0.019, 0.4], [0.664, 0.852, 0.018, 1.3], [0.555, 0.812, 0.012, 0.3], [0.425, 0.868, 0.011, 0.8]]
const CLOUDS = [[-0.25, 0.815, 0.05], [0.21, 0.735, 0.042], [-0.79, 0.575, 0.046], [-0.4, 0.535, 0.034], [0.02, 0.9, 0.036]]

export default function scene() {
  const rnd = rng(0x2027)
  // A sheet of paper: its shadow first, a little down and to the right, then the sheet. `draw` is
  // given a way to choose a color, which turns every color dark for the shadow.
  const sheet = (draw) => `<g transform="translate(5 9)" opacity=".36" filter="url(#lnS)">${draw(() => DARK)}</g>${draw((c) => c)}`

  // The edge of a hill as points across the window.
  const ridge = (up) => { let d = ''; for (let i = 0; i <= 64; i++) { const x = -0.93 + (1.61 * i) / 64; d += `${i ? 'L' : 'M'}${f(X(x))} ${f(Y(up(x)))}` } return d }
  const hill = (up, tone) => { const d = ridge(up); return sheet((c) => `<path d="${d}V${H}H0z" fill="${c(tone)}"/><path d="${d}" fill="none" stroke="${c(GOLD)}" stroke-width="3.6"/>`) }

  let flecks = ''
  for (let i = 0; i < 64; i++) { const x = rnd() * W, y = 50 + rnd() * 620, s = 2 + rnd() * 3; flecks += `M${f(x)} ${f(y - s)}l${f(s)} ${f(s)}l${f(-s)} ${f(s)}l${f(-s)} ${f(-s)}z` }

  // Clouds: four rounds on a flat foot, edged in gold, with two curls.
  const clouds = CLOUDS.map(([cx, cy, big], k) => {
    const s = big * 1000, x0 = X(cx), y0 = Y(cy)
    const rounds = [[0, 0.1, 1], [-1.18, -0.2, 0.72], [1.22, -0.14, 0.78], [0.5, 0.6, 0.6]]
    const foot = y0 + 0.47 * s
    const lumps = (grow, fill) => rounds.map(([dx, dy, r]) => `<circle cx="${f(x0 + dx * s)}" cy="${f(y0 - dy * s)}" r="${f(r * s + grow)}" fill="${fill}"/>`).join('')
    return `<clipPath id="lnC${k}"><rect x="${f(x0 - 2.2 * s)}" y="${f(y0 - 1.5 * s)}" width="${f(4.4 * s)}" height="${f(1.97 * s)}"/></clipPath>` + sheet((c) => `<g clip-path="url(#lnC${k})">${lumps(0, c(GOLD))}${lumps(-4.2, c('#c4432d'))}<path d="M${f(x0 - 1.9 * s)} ${f(foot - 2.1)}h${f(3.9 * s)}" stroke="${c(GOLD)}" stroke-width="4.2"/><path d="M${f(x0 + 0.52 * s)} ${f(y0 - 0.1 * s)}A${f(0.52 * s)} ${f(0.52 * s)} 0 1 0 ${f(x0)} ${f(y0 - 0.1 * s + 0.52 * s)}M${f(x0 - 1.52 * s)} ${f(y0 + 0.2 * s)}A${f(0.34 * s)} ${f(0.34 * s)} 0 1 1 ${f(x0 - 1.18 * s)} ${f(y0 + 0.54 * s)}" fill="none" stroke="${c(GOLD)}" stroke-width="${f(0.13 * s)}"/></g>`)
  }).join('')

  // The pagoda: a foot, five stories each with a lit door, two windows, and a roof whose eaves turn up, and a spire.
  const px = X(0.535), py = Y(0.235)
  const pagoda = sheet((c) => {
    let out = `<rect x="${f(px - 108)}" y="${f(py - 2)}" width="216" height="28" fill="${c('#50060e')}" stroke="${c(GOLD)}" stroke-width="3"/>`
    for (let k = 0; k < 5; k++) {
      const w = 80 - 11.5 * k, foot = py - k * 88, reach = w * 1.3, top = (w - 11.5) * 0.66
      out += `<rect x="${f(px - w * 0.62)}" y="${f(foot - 54)}" width="${f(w * 1.24)}" height="56" fill="${c('#620810')}" stroke="${c(GOLD)}" stroke-width="2.6"/>`
      out += `<path d="M${f(px - w * 0.13)} ${f(foot - 1)}v-34a${f(w * 0.13)} ${f(w * 0.13)} 0 0 1 ${f(w * 0.26)} 0v34zM${f(px - w * 0.45)} ${f(foot - 17)}h${f(w * 0.14)}v-22h${f(-w * 0.14)}zM${f(px + w * 0.31)} ${f(foot - 17)}h${f(w * 0.14)}v-22h${f(-w * 0.14)}z" fill="${c('#ffcf60')}"/>`
      out += `<path d="M${f(px - reach)} ${f(foot - 52 - 15)}Q${f(px)} ${f(foot - 52 + 13)} ${f(px + reach)} ${f(foot - 52 - 15)}L${f(px + top)} ${f(foot - 88)}H${f(px - top)}z" fill="${c('#961214')}" stroke="${c(GOLD)}" stroke-width="3" stroke-linejoin="round"/>`
    }
    return out + `<rect x="${f(px - 4.5)}" y="${f(py - 515)}" width="9" height="80" fill="${c('#70090e')}"/><path d="M${f(px - 11.5)} ${f(py - 492)}h23M${f(px - 15)} ${f(py - 474)}h30" stroke="${c(GOLD)}" stroke-width="5.6"/><circle cx="${f(px)}" cy="${f(py - 522)}" r="9.5" fill="${c(GOLD)}"/>`
  })

  // The goat, in its own measures: one unit is 109 points, and up is up.
  const goat = sheet((c) => {
    const cream = c('#f4dfb0'), far = c('#d2b07c'), hoof = c('#a8702a'), red = c('#a81416')
    const round = (x, y, rx, ry, fill, turn = 0) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" fill="${fill}"${turn ? ` transform="rotate(${turn} ${n(x)} ${n(y)})"` : ''}/>`
    const leg = (x, wide, fill, shoe) => `<rect x="${n(x - wide)}" y="-1.03" width="${n(wide * 2)}" height="0.82" rx="0.04" fill="${fill}"/><rect x="${n(x - wide - 0.006)}" y="-1.05" width="${n(wide * 2 + 0.012)}" height="0.125" rx="0.02" fill="${shoe}"/>`
    let petals = ''
    for (let k = 0; k < 5; k++) { const a = 0.3 + (k * Math.PI * 2) / 5; petals += round(-0.08 + 0.165 * Math.cos(a), 0.02 + 0.165 * Math.sin(a), 0.15, 0.12, red, Math.round((a * 180) / Math.PI)) }
    return `<g transform="translate(${f(X(-0.552))} ${f(Y(0.372))}) scale(109 -109)">${leg(-0.36, 0.075, far, c('#8f5a1e'))}${leg(0.44, 0.075, far, c('#8f5a1e'))}<path d="M0.992 0.9A0.3 0.3 0 1 1 0.54 0.716" fill="none" stroke="${c('#b47c2c')}" stroke-width="0.1"/>${round(-0.74, 0.36, 0.19, 0.09, cream, 26)}${round(0, 0, 0.8, 0.47, cream)}${round(0.6, 0.32, 0.31, 0.47, cream)}${leg(-0.56, 0.082, cream, hoof)}${leg(0.27, 0.082, cream, hoof)}<rect x="0.35" y="0.325" width="0.54" height="0.07" rx="0.01" fill="${c('#c01818')}" transform="rotate(20 0.62 0.36)"/>${round(0.88, 0.74, 0.34, 0.275, cream)}${round(1.15, 0.63, 0.21, 0.165, cream)}${round(1.13, 0.38, 0.06, 0.17, cream, 15)}<path d="M0.886 0.9A0.31 0.31 0 1 1 0.42 0.685" fill="none" stroke="${c(GOLD)}" stroke-width="0.124"/><path d="M0.886 0.9A0.31 0.31 0 1 1 0.42 0.685" fill="none" stroke="${c('#b47c2c')}" stroke-width="0.07" stroke-dasharray="0.05 0.1"/>${round(0.6, 0.76, 0.17, 0.07, far, -26)}<circle cx="0.99" cy="0.8" r="0.052" fill="${c('#2a070a')}"/><circle cx="1.31" cy="0.66" r="0.03" fill="${c('#7c1a1a')}"/>${petals}<circle cx="-0.08" cy="0.02" r="0.05" fill="${c(GOLD)}"/><path d="M-0.41 0.02A0.11 0.11 0 1 1 -0.52 -0.09M0.36 -0.05A0.11 0.11 0 1 1 0.25 0.06" fill="none" stroke="${red}" stroke-width="0.06"/><circle cx="0.76" cy="0.2" r="0.075" fill="${c(GOLD)}"/><rect x="0.715" y="0.162" width="0.09" height="0.016" fill="${c('#7a4614')}"/></g>`
  })

  // Three rows of round waves along the foot, each ringed in gold.
  let waves = ''
  for (let k = 0; k < 3; k++) {
    const round = (0.06 - 0.006 * k) * 1000, cy = Y(0.082 - 0.047 * k), tone = ['#70090e', '#8c0c0f', '#55060e'][k]
    const at = []
    for (let x = round - ((k * round) % (2 * round)) - 2 * round - 2; x < W + round; x += 2 * round) at.push(x + 928 - Math.floor(928 / (2 * round)) * 2 * round - 2 * round)
    waves += sheet((c) => `<path d="M0 ${f(cy)}H${W}V${H}H0z" fill="${c(tone)}"/>` + at.map((x) => `<circle cx="${f(x)}" cy="${f(cy)}" r="${f(round - 2)}" fill="${c(tone)}" stroke="${c(GOLD)}" stroke-width="4"/>`).join('')) + `<path d="${at.map((x) => `M${f(x - 0.63 * round)} ${f(cy)}a${f(0.63 * round)} ${f(0.63 * round)} 0 0 1 ${f(1.26 * round)} 0M${f(x - 0.3 * round)} ${f(cy)}a${f(0.3 * round)} ${f(0.3 * round)} 0 0 1 ${f(0.6 * round)} 0`).join('')}" fill="none" stroke="${GOLD}" stroke-width="6.4"/>`
  }

  // The valance along the top.
  const scallops = []
  for (let x = 928 - 13 * 74 + 37; x < W + 40; x += 74) scallops.push(x)
  const valance = sheet((c) => scallops.map((x) => `<circle cx="${f(x)}" cy="38" r="35" fill="${c('#4c040c')}" stroke="${c(GOLD)}" stroke-width="4"/>`).join('') + `<rect width="${W}" height="38" fill="${c('#4c040c')}"/>`) + `<path d="${scallops.map((x) => `M${f(x)} 46.5v11`).join('')}" stroke="${GOLD}" stroke-width="11" stroke-linecap="round"/>`

  // The plum branch and its blossoms.
  const branch = sheet((c) => {
    let out = `<g fill="none" stroke="${c('#3a100d')}" stroke-linecap="round"><path d="M${X(0.7)} ${Y(0.905)}L${X(0.56)} ${Y(0.848)}" stroke-width="17"/><path d="M${X(0.56)} ${Y(0.848)}L${X(0.44)} ${Y(0.878)}" stroke-width="11"/><path d="M${X(0.575)} ${Y(0.853)}L${X(0.505)} ${Y(0.79)}M${X(0.66)} ${Y(0.89)}L${X(0.6)} ${Y(0.94)}" stroke-width="9"/></g>`
    for (const [x, y, size, turn] of BLOSSOMS) {
      const s = size * 1000
      if (size < 0.014) { out += `<circle cx="${f(X(x))}" cy="${f(Y(y))}" r="${f(0.7 * s)}" fill="${c('#f29e9e')}"/>`; continue }
      for (let k = 0; k < 5; k++) { const a = turn + (k * Math.PI * 2) / 5; out += `<ellipse cx="${f(X(x) + 0.55 * s * Math.cos(a))}" cy="${f(Y(y) - 0.55 * s * Math.sin(a))}" rx="${f(0.5 * s)}" ry="${f(0.4 * s)}" fill="${c('#fbd5cf')}" transform="rotate(${Math.round((-a * 180) / Math.PI)} ${f(X(x) + 0.55 * s * Math.cos(a))} ${f(Y(y) - 0.55 * s * Math.sin(a))})"/>` }
      out += `<circle cx="${f(X(x))}" cy="${f(Y(y))}" r="${f(0.3 * s)}" fill="${c('#ea6a6a')}"/><circle cx="${f(X(x))}" cy="${f(Y(y))}" r="${f(0.17 * s)}" fill="${c(GOLD)}"/>`
    }
    return out
  })

  // The lanterns: a cord, a body lit from inside with gold ribs, two caps, a knot, and a tassel.
  // Each swings from where it hangs, and its light flickers.
  const lanterns = LANTERNS.map(([x, long, wide, secs], i) => {
    const hx = X(x), top = Y(0.962), cy = Y(0.962 - long), rx = wide * 1000, ry = wide * 840
    const ribs = [0.36, 0.66, 0.87].map((q) => `<ellipse cx="${f(hx)}" cy="${f(cy)}" rx="${f(q * rx)}" ry="${f(ry)}"/>`).join('')
    return `<circle cx="${f(hx)}" cy="${f(cy)}" r="${f(rx * 3.4)}" fill="url(#lnG)" style="animation:ln-f ${onTick(1.1 + i * 0.4)}s steps(5,end) infinite"/><g style="transform-origin:${f(hx)}px ${f(top)}px;animation:ln-s ${onTick(secs)}s steps(${Math.round(secs * 10)},end) -${onTick(i * 0.9)}s infinite alternate"><path d="M${f(hx)} ${f(top)}V${f(cy + ry + rx * 1.05)}" stroke="#a8742a" stroke-width="2.6"/><rect x="${f(hx - rx * 0.17)}" y="${f(cy + ry + rx * 1.02)}" width="${f(rx * 0.34)}" height="${f(rx * 1.36)}" rx="3" fill="#d81c14"/><ellipse cx="${f(hx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="url(#lnB)"/><g fill="none" stroke="#f0b446" stroke-width="2.2">${ribs}<path d="M${f(hx)} ${f(cy - ry)}v${f(2 * ry)}"/></g><path d="M${f(hx - rx * 0.44)} ${f(cy - ry - 3)}h${f(rx * 0.88)}M${f(hx - rx * 0.44)} ${f(cy + ry + 3)}h${f(rx * 0.88)}" stroke="${GOLD}" stroke-width="15"/><circle cx="${f(hx)}" cy="${f(cy + ry + rx * 1.02)}" r="${f(rx * 0.2)}" fill="${GOLD}"/></g>`
  }).join('')

  let confetti = ''
  for (let i = 0; i < 44; i++) {
    const x = rnd() * W, y = 60 + rnd() * 880, s = 4 + rnd() * 5
    const secs = onTick(1.4 + rnd() * 2.6)
    confetti += `<path d="M${f(x)} ${f(y - s)}l${f(s * 0.7)} ${f(s)}l${f(-s * 0.7)} ${f(s)}l${f(-s * 0.7)} ${f(-s)}z" style="animation:ln-c ${secs}s steps(4,end) -${onTick(rnd() * secs)}s infinite"/>`
  }

  return svgDoc({
    defs: `<linearGradient id="lnK" x2="0" y2="1"><stop offset="0" stop-color="#45040b"/><stop offset=".3" stop-color="#6e110c"/><stop offset=".45" stop-color="#a4230f"/><stop offset=".58" stop-color="#bc2a10"/><stop offset=".72" stop-color="#a0220f"/><stop offset=".86" stop-color="#6e110c"/><stop offset="1" stop-color="#4f080a"/></linearGradient><radialGradient id="lnG"><stop offset="0" stop-color="#ffb060" stop-opacity=".36"/><stop offset=".35" stop-color="#ff7a30" stop-opacity=".15"/><stop offset="1" stop-color="#ff7a30" stop-opacity="0"/></radialGradient><radialGradient id="lnB"><stop offset="0" stop-color="#ffd27a"/><stop offset=".45" stop-color="#f4601c"/><stop offset="1" stop-color="#a00e0c"/></radialGradient><filter id="lnS" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter><linearGradient id="lnCalm"><stop offset=".26" stop-color="#0c0204" stop-opacity="0"/><stop offset=".41" stop-color="#0c0204" stop-opacity=".6"/><stop offset=".76" stop-color="#0c0204" stop-opacity=".6"/><stop offset=".9" stop-color="#0c0204" stop-opacity="0"/></linearGradient><radialGradient id="lnEdge" r=".75"><stop offset=".45" stop-color="#0c0204" stop-opacity="0"/><stop offset="1" stop-color="#0c0204" stop-opacity=".5"/></radialGradient>`,
    css: '@keyframes ln-f{0%,100%{opacity:1}35%{opacity:.7}70%{opacity:.9}}@keyframes ln-c{0%,100%{opacity:.95}50%{opacity:.1}}@keyframes ln-s{from{transform:rotate(-3.4deg)}to{transform:rotate(3.4deg)}}',
    body: `<rect width="${W}" height="${H}" fill="url(#lnK)"/><path d="${flecks}" fill="${GOLD}" opacity=".85"/>${clouds}${hill((x) => 0.455 + 0.05 * Math.sin(x * 3.1 + 1.2) + 0.022 * Math.sin(x * 7.3 + 0.4), '#981411')}${hill((x) => 0.375 + 0.045 * Math.sin(x * 4.3 + 2.6) + 0.02 * Math.sin(x * 9.1 + 1.7), '#770c10')}${pagoda}${hill((x) => Math.max(0.2 + 0.075 * Math.exp(-((x + 0.55) ** 2) / 0.05) + 0.012 * Math.sin(x * 9), 0.185 + 0.062 * Math.exp(-((x - 0.56) ** 2) / 0.06) + 0.012 * Math.sin(x * 8 + 2)), '#5a070e')}${goat}${waves}${valance}${branch}${lanterns}<g fill="#f0b649">${confetti}</g><rect width="${W}" height="${H}" fill="url(#lnEdge)"/><rect width="${W}" height="${H}" fill="url(#lnCalm)"/>`,
  })
}
