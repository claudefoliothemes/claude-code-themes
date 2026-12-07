// A hidden village at dusk under a sandstone cliff with five giant faces carved into it, trees
// along the cliff top, rows of houses under coloured tile roofs with lit windows, a tiered tower,
// and a string of paper lanterns that glow. This picture is the theme on its own wherever
// shaders do not play; where they do, tools/shaders/ninja-village-live.ts draws the same village
// live, with leaves on the wind that the pointer blows about.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

export default function scene() {
  const rnd = rng(0x51a7)
  const top = (x) => 250 - 26 * Math.sin(x * 0.0021 + 0.6) - 14 * Math.sin(x * 0.0057 + 2)
  let cliff = `M0 ${f(top(0))}`
  let crowns = `M0 ${f(top(0))}`
  for (let x = 20; x <= W; x += 20) { cliff += `L${x} ${f(top(x))}`; crowns += `L${x} ${f(top(x) - 14 - 16 * Math.abs(Math.sin(x * 0.08 + 2 * Math.sin(x * 0.019))))}` }
  cliff += `V640H0z`
  crowns += `V${f(top(W) + 6)}H0z`
  let strata = ''
  for (let y = 300; y < 620; y += 34) { strata += `M0 ${y}`; for (let x = 80; x <= W; x += 80) strata += `L${x} ${f(y + 8 * Math.sin(x * 0.01 + y))}` }
  // One carved head: its shadow, the hair, the head, and a face with level, open eyes.
  const face = (cx, cy, hair) =>
    `<ellipse cx="${cx + 14}" cy="${cy + 12}" rx="66" ry="84" fill="#5a3526" fill-opacity=".45"/>` +
    hair +
    `<path d="M${cx - 62} ${cy - 10}a62 78 0 0 1 124 0q0 54 -38 86q-24 18 -48 0q-38 -32 -38 -86z" fill="#e2a868"/>` +
    `<path d="M${cx} ${cy - 88}a62 78 0 0 1 62 78q0 54 -38 86q-12 9 -24 9z" fill="#a8703f" fill-opacity=".35"/>` +
    `<path d="M${cx - 44} ${cy - 30}h30M${cx + 14} ${cy - 30}h30" stroke="#f0c088" stroke-width="7" stroke-linecap="round"/>` +
    `<ellipse cx="${cx - 28}" cy="${cy - 6}" rx="16" ry="11" fill="#f2c592"/><ellipse cx="${cx + 28}" cy="${cy - 6}" rx="16" ry="11" fill="#f2c592"/>` +
    `<path d="M${cx - 44} ${cy - 12}q16 -10 32 0M${cx + 12} ${cy - 12}q16 -10 32 0" fill="none" stroke="#6b4028" stroke-width="6" stroke-linecap="round"/>` +
    `<circle cx="${cx - 28}" cy="${cy - 6}" r="7" fill="#6b4028"/><circle cx="${cx + 28}" cy="${cy - 6}" r="7" fill="#6b4028"/>` +
    `<path d="M${cx + 3} ${cy + 8}v16M${cx - 15} ${cy + 42}h30" stroke="#7a4c30" stroke-width="5.5" stroke-linecap="round"/>`
  const FACES = [
    [344, 430, `<path d="M312 470l32 110l32 -110z" fill="#b8804a"/>`],
    [512, 370, `<circle cx="512" cy="274" r="24" fill="#b8804a"/><path d="M450 350a62 60 0 0 1 124 0z" fill="#b8804a"/>`],
    [680, 430, `<path d="M600 430a80 86 0 0 1 160 0v60h-160z" fill="#b8804a"/>`],
    [848, 370, `<path d="M778 360l14 -70l22 40l14 -62l20 54l22 -52l12 60l24 -38l12 68z" fill="#b8804a"/>`],
    [1016, 430, `<ellipse cx="1016" cy="424" rx="84" ry="98" fill="#b8804a"/>`],
  ]
  const ROOFS = ['#b0492a', '#27706a', '#c0862f', '#465a8c']
  // A row of houses along a base line.
  const row = (base, step, tall, dim) => {
    let out = ''
    for (let x = -20; x < W; x += step) {
      const half = step * (0.3 + 0.14 * rnd()), height = tall * (0.6 + 0.4 * rnd()), cx = x + step / 2
      out += `<rect x="${f(cx - half)}" y="${f(base - height)}" width="${f(half * 2)}" height="${f(height + 120)}" fill="#8c7458" fill-opacity="${dim}"/>`
      out += `<path d="M${f(cx - half - 10)} ${f(base - height)}L${f(cx - half * 0.3)} ${f(base - height - tall * 0.42)}H${f(cx + half * 0.3)}L${f(cx + half + 10)} ${f(base - height)}z" fill="${ROOFS[Math.floor(rnd() * 4)]}" fill-opacity="${dim}"/>`
      for (let wy = base - height + 16; wy < base + 60; wy += 34) for (let wx = cx - half + 10; wx < cx + half - 16; wx += 26) out += `<rect x="${f(wx)}" y="${f(wy)}" width="12" height="15" fill="${rnd() > 0.6 ? '#ffd27a' : '#1c1f33'}"/>`
    }
    return out
  }
  let lanterns = ''
  for (let x = 40; x < W; x += 80) { const t = x / W; lanterns += `<ellipse cx="${x}" cy="${f(771 - 220 * t * (1 - t))}" rx="9" ry="13" fill="${rnd() > 0.5 ? '#ff7a3c' : '#ffb04a'}"/>` }
  const tier = (y, half) => `<path d="M${1464 - half} ${y}q${half} -22 ${half} -34q0 12 ${half} 34q-${half} -12 -${half * 2} 0z" fill="#2c6a58"/><rect x="${f(1464 - half * 0.52)}" y="${y}" width="${f(half * 1.04)}" height="62" fill="#8a2f22"/><rect x="1456" y="${y + 18}" width="16" height="22" fill="#ffd27a"/>`

  return svgDoc({
    defs:
      `<linearGradient id="v-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2259"/><stop offset=".55" stop-color="#9c5c8e"/><stop offset="1" stop-color="#ff9c56"/></linearGradient>` +
      `<linearGradient id="v-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e79d56"/><stop offset="1" stop-color="#7a5258"/></linearGradient>`,
    css: `@keyframes v-glow{0%{opacity:.7}100%{opacity:1}}`,
    body:
      `<rect width="${W}" height="320" fill="url(#v-sky)"/><ellipse cx="480" cy="250" rx="420" ry="120" fill="#ffd08a" fill-opacity=".35"/>` +
      `<path d="${crowns}" fill="#16281f"/><path d="${cliff}" fill="url(#v-rock)"/><path d="${strata}" fill="none" stroke="#8a5a3c" stroke-width="3" stroke-opacity=".3"/>` +
      FACES.map(([x, y, hair]) => face(x, y, hair)).join('') +
      `<path d="M1352 620l72 -90l-72 -90l72 -90l-72 -80" fill="none" stroke="#f0c088" stroke-width="7" stroke-opacity=".8"/>` +
      `<rect y="610" width="${W}" height="390" fill="#1c2c27"/>` +
      row(640, 90, 70, 0.75) + row(750, 125, 100, 0.9) + row(890, 170, 100, 1) +
      tier(770, 96) + tier(676, 77) + tier(582, 58) + `<path d="M1464 470v112" stroke="#33231e" stroke-width="5"/>` +
      `<path d="M0 771Q800 661 ${W} 771" fill="none" stroke="#161014" stroke-width="2.5"/><g style="animation:v-glow 1.6s steps(16,end) infinite alternate">${lanterns}</g>` +
      `<path d="M0 865L640 955V${H}H0z" fill="#a23f25"/><path d="M0 865L640 955" stroke="#e0603a" stroke-width="7"/>` +
      `<ellipse cx="1584" cy="890" rx="160" ry="150" fill="#12261b"/><ellipse cx="1344" cy="980" rx="96" ry="84" fill="#16301f"/>`,
  })
}
