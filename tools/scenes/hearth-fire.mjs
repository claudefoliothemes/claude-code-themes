// A wide fire along the foot of a dark brick wall, over charred logs, with sparks rising. This
// picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/hearth-fire.ts draws the same fire live and lets the pointer stoke it.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

export default function scene() {
  const rnd = rng(0xf17e)
  // Mortar lines: courses 44 tall, bricks 120 long, every other course half a brick along.
  let mortar = ''
  for (let r = 0; r * 44 < H; r++) {
    const y = H - r * 44
    mortar += `M0 ${y}H${W}`
    for (let x = r % 2 ? 60 : 0; x < W; x += 120) mortar += `M${x} ${y}V${y - 44}`
  }
  // One layer of flame: a row of tongues, each a leaning teardrop.
  const tongues = (count, tall, wide, fill) => {
    let d = ''
    for (let i = 0; i < count; i++) {
      const c = ((i + 0.2 + 0.6 * rnd()) / count) * W
      const h = tall * (0.55 + 0.6 * rnd())
      const w = wide * (0.7 + 0.6 * rnd())
      const lean = (rnd() - 0.5) * w * 1.2
      d += `M${f(c - w)} ${H}Q${f(c - w * 0.9)} ${f(H - h * 0.5)} ${f(c + lean)} ${f(H - h)}Q${f(c + w * 0.8)} ${f(H - h * 0.45)} ${f(c + w)} ${H}Z`
    }
    return `<path d="${d}" fill="${fill}"/>`
  }
  const lick = (seconds, body) => `<g style="transform-origin:0 ${H}px;animation:h-lick ${seconds}s steps(${Math.round(seconds * 10)},end) infinite alternate">${body}</g>`
  // Logs: long bars with round ends at a slight tilt, embers along their tops.
  let logs = ''
  for (let i = 0; i < 4; i++) {
    const x = 60 + i * 400 + 40 * rnd()
    const y = H - 62 - 12 * rnd()
    const tilt = f((rnd() - 0.5) * 7)
    logs += `<g transform="rotate(${tilt} ${f(x + 170)} ${f(y + 28)})"><rect x="${f(x)}" y="${f(y)}" width="340" height="56" rx="28" fill="#1d100a"/>` +
      `<path d="M${f(x + 30)} ${f(y + 8)}H${f(x + 310)}" stroke="#ff7a2a" stroke-width="7" stroke-linecap="round" stroke-opacity=".7"/>` +
      `<path d="M${f(x + 60)} ${f(y + 26)}H${f(x + 150)}M${f(x + 190)} ${f(y + 34)}H${f(x + 290)}" stroke="#e2551c" stroke-width="4" stroke-linecap="round" stroke-opacity=".6"/></g>`
  }
  // Sparks, drawn twice a climb apart so their rise loops.
  let sparks = ''
  for (let i = 0; i < 12; i++) { const x = f(rnd() * W), y = f(H * (0.3 + 0.6 * rnd())); sparks += `<circle cx="${x}" cy="${y}" r="3"/><circle cx="${x}" cy="${f(y + 600)}" r="3"/>` }

  return svgDoc({
    defs:
      `<linearGradient id="h-warm" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff7a2a" stop-opacity=".5"/><stop offset=".55" stop-color="#b03a12" stop-opacity=".14"/><stop offset="1" stop-color="#b03a12" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="h-heart" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff6c8"/><stop offset="1" stop-color="#ffd23a"/></linearGradient>`,
    css: `@keyframes h-lick{0%{transform:scale(1,1)}50%{transform:scale(1,1.09)}100%{transform:scale(1,.94)}}@keyframes h-rise{0%{transform:translate(0,0)}100%{transform:translate(40px,-600px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="#170b09"/><path d="${mortar}" stroke="#0b0504" stroke-width="4" fill="none"/><rect width="${W}" height="${H}" fill="url(#h-warm)"/>` +
      lick(2.2, tongues(9, 470, 120, '#d8300c')) + logs +
      lick(1.7, tongues(10, 380, 100, '#ff7a14')) + lick(1.3, tongues(11, 280, 84, '#ffc21f')) + lick(1.9, tongues(9, 170, 70, 'url(#h-heart)')) +
      `<g fill="#ffc46a" style="animation:h-rise 9s steps(90,end) infinite">${sparks}</g>`,
  })
}
