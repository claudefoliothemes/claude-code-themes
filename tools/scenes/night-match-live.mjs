// Night Match Live's picture for wherever its shader (tools/shaders/night-match-live.ts) does not
// play: the same stadium in plain vector, worked out with the same camera, with camera flashes in
// the stands, a ball that is passed between two players, and beams that breathe. Every change lands
// on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const HORIZON = 0.633, RISE = 31.2, LENS = 0.952
// A spot on the grass, in meters across and up the pitch from its middle, as a point in the picture.
const at = (x, z) => [f(W / 2 + ((LENS * x) / (100 + z)) * H), f(H - (HORIZON - RISE / (100 + z)) * H)]
const poly = (...spots) => spots.map(([x, z]) => at(x, z).join(' ')).join('L')
const arc = (cx, r, from, to, n = 24) => 'M' + Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return at(cx + r * Math.cos(a), r * Math.sin(a)).join(' ') }).join('L')

export default function scene() {
  const rnd = rng(0x5ca1)
  let stripes = ''
  for (let i = 0; i < 7; i++) stripes += `<path d="M${poly([-52.5 + i * 15, -34], [-45 + i * 15, -34], [-45 + i * 15, 34], [-52.5 + i * 15, 34])}Z"/>`
  const box = (s, x, z) => `M${poly([s * 52.5, -z], [s * x, -z], [s * x, z], [s * 52.5, z])}`
  const chalk = `<path d="M${poly([-52.5, -34], [52.5, -34], [52.5, 34], [-52.5, 34])}ZM${poly([0, -34], [0, 34])}${box(-1, 36, 20.2)}${box(1, 36, 20.2)}${box(-1, 47, 9.2)}${box(1, 47, 9.2)}${arc(0, 9.15, 0, Math.PI * 2, 40)}${arc(-41.5, 9.15, -0.92, 0.92, 12)}${arc(41.5, 9.15, Math.PI - 0.92, Math.PI + 0.92, 12)}"/>`
  // The stand: the back and the two ends, filled with a pattern of fans, a lit rail, and a roof line.
  const edge = (y0, y1) => [[0, y0[0]], [380, y0[1]], [1220, y0[1]], [1600, y0[0]], [1600, y1[0]], [1220, y1[1]], [380, y1[1]], [0, y1[0]]]
  const stand = (y0, y1) => 'M' + edge(y0, y1).map((q) => q.join(' ')).join('L') + 'Z'
  const goal = (s) => {
    const [nx, ny] = at(s * 52.5, -12), [fx, fy] = at(s * 52.5, 12), tn = f((LENS * 9 * H) / 88), tf = f((LENS * 9 * H) / 112)
    const back = s * 52
    return `<path d="M${nx} ${ny}L${nx + back} ${ny}L${nx + back} ${f(ny - tn * 0.45)}L${nx} ${f(ny - tn)}Z" fill="url(#nm-net)"/><path d="M${nx} ${ny}V${f(ny - tn)}L${fx} ${f(fy - tf)}V${fy}Z" fill="url(#nm-net)"/><path d="M${nx} ${ny}V${f(ny - tn)}L${fx} ${f(fy - tf)}V${fy}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>`
  }
  const lamps = [145, 530, 1070, 1455].map((x, i) => {
    const y = i % 3 ? 250 : 142
    let bulbs = ''
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) bulbs += `<circle cx="${x - 45 + c * 18}" cy="${y - 14 + r * 14}" r="6.2"/>`
    const aim = 800 + (x - 800) * 0.45
    return `<path d="M${x - 40} ${y}L${f(aim - 170)} 760L${f(aim + 170)} 760L${x + 40} ${y}Z" fill="url(#nm-beam)" style="animation:nm-breathe ${onTick(5 + i)}s steps(20,end) infinite"/><path d="M${x - 28} ${y + 16}v60M${x + 28} ${y + 16}v60" stroke="#18202e" stroke-width="5"/><rect x="${x - 54}" y="${y - 23}" width="108" height="46" fill="#161b27"/><g fill="#fffdf2">${bulbs}</g>`
  }).join('')
  const player = (x, z, red, lean) => {
    const [px, py] = at(x, z), k = f(58 / (1 + z / 100)) / 100
    return `<g transform="translate(${px} ${py}) scale(${f(k * 100) / 100})"><ellipse rx="34" ry="8" fill="#04140a" opacity=".5"/><path d="M-6 -46L${-12 - lean} -2M6 -46L${12 + lean} -2" stroke="${red ? '#d92a38' : '#2f6de0'}" stroke-width="10"/><path d="M-12 -56h24v14h-24Z" fill="${red ? '#f3f3f3' : '#16204a'}"/><path d="M-14 -80h28l3 26h-34Z" fill="${red ? '#ea2f3e' : '#3273ff'}"/><path d="M-15 -78l-7 24M15 -78l7 24" stroke="${red ? '#ea2f3e' : '#3273ff'}" stroke-width="8"/><circle cy="-91" r="9" fill="#e0a982"/><path d="M-9 -93a9 9 0 0 1 18 0Z" fill="#2c1c14"/></g>`
  }
  const squad = [[-34, -9, 1, 5], [-14, 13, 1, 2], [14, -13, 1, 6], [37, 8, 1, 3], [-39, 12, 0, 3], [-20, -17, 0, 6], [21, 16, 0, 2], [32, -14, 0, 5]].map(([x, z, red, lean]) => player(x, z, red, lean)).join('')
  const [ax, ay] = at(-32, -10), [bx, by] = at(16, -14)
  let flashes = ''
  for (let i = 0; i < 26; i++) {
    const secs = onTick(3 + rnd() * 5), side = i % 3
    const x = side === 0 ? rnd() * 360 : side === 1 ? 1240 + rnd() * 350 : 400 + rnd() * 800
    flashes += `<circle cx="${f(x)}" cy="${f(345 + rnd() * (side === 2 ? 190 : 260))}" r="6" style="animation:nm-flash ${secs}s steps(1,end) -${onTick(rnd() * secs)}s infinite"/>`
  }
  let heads = ''
  for (let i = 0; i < 21; i++) heads += `<circle cx="${i * 78 + 20 + f(rnd() * 14)}" cy="${f(936 - rnd() * 18)}" r="22"/><rect x="${i * 78 - 18}" y="956" width="76" height="60" rx="26"/>`
  const crowd = (id, a, b, c) => `<pattern id="${id}" width="40" height="22" patternUnits="userSpaceOnUse"><rect width="40" height="22" fill="#080a14"/><path d="M1 6h8v5h-8ZM21 6h8v5h-8ZM11 17h8v5h-8ZM31 17h8v5h-8Z" fill="${a}"/><path d="M11 6h8v5h-8ZM31 17h8v5h-8Z" fill="${b}"/><path d="M31 6h8v5h-8ZM1 17h8v5h-8Z" fill="${c}"/><path d="M21 17h8v5h-8Z" fill="${a}"/><path d="M3 1h4v4h-4ZM13 1h4v4h-4ZM23 1h4v4h-4ZM33 1h4v4h-4ZM3 12h4v4h-4ZM13 12h4v4h-4ZM23 12h4v4h-4ZM33 12h4v4h-4Z" fill="#a87c5e"/></pattern>`
  return svgDoc({
    defs: `<linearGradient id="nm-sky" x2="0" y2="1"><stop offset="0" stop-color="#03060f"/><stop offset="1" stop-color="#14203f"/></linearGradient><linearGradient id="nm-beam" x2="0" y2="1"><stop offset="0" stop-color="#d6e8ff" stop-opacity=".5"/><stop offset="1" stop-color="#d6e8ff" stop-opacity="0"/></linearGradient><linearGradient id="nm-dim" x2="0" y2="1"><stop offset="0" stop-color="#050710" stop-opacity=".6"/><stop offset="1" stop-color="#050710" stop-opacity=".08"/></linearGradient><radialGradient id="nm-pool" cx=".5" cy=".55" r=".65"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#021008" stop-opacity=".5"/></radialGradient><pattern id="nm-net" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0H11M0 0V11" stroke="#e6eef6" stroke-opacity=".55" stroke-width="1.6"/></pattern>${crowd('nm-red', '#8c2430', '#454a5c', '#b9bcc6')}${crowd('nm-blue', '#2c4f9c', '#454a5c', '#b9bcc6')}<clipPath id="nm-left"><rect width="800" height="1000"/></clipPath><clipPath id="nm-right"><rect x="800" width="800" height="1000"/></clipPath>`,
    css: '@keyframes nm-flash{0%{opacity:1}4%,100%{opacity:0}}@keyframes nm-breathe{0%,100%{opacity:1}50%{opacity:.72}}@keyframes nm-pass{0%,8%{transform:translate(0,0)}42%,58%{transform:translate(' + f(bx - ax) + 'px,' + f(by - ay) + 'px)}92%,100%{transform:translate(0,0)}}',
    body:
      `<rect width="${W}" height="${H}" fill="url(#nm-sky)"/>` +
      `<path d="${stand([190, 318], [800, 566])}" fill="url(#nm-red)" clip-path="url(#nm-left)"/><path d="${stand([190, 318], [800, 566])}" fill="url(#nm-blue)" clip-path="url(#nm-right)"/><path d="${stand([190, 318], [800, 566])}" fill="url(#nm-dim)"/>` +
      `<path d="${stand([150, 285], [205, 330])}" fill="#0b0e18"/><path d="M0 192L380 318H1220L1600 192" fill="none" stroke="#dcecff" stroke-width="4"/><path d="M0 468L380 424H1220L1600 468" fill="none" stroke="#0b0e18" stroke-width="30"/><path d="M0 468L380 424H1220L1600 468" fill="none" stroke="#3fa8ea" stroke-width="13" stroke-dasharray="70 0"/>` +
      `<path d="M0 800L380 566H1220L1600 800V1000H0Z" fill="#12331f"/><path d="M${poly([-57, -39], [57, -39], [57, 39], [-57, 39])}Z" fill="#1c6e34"/><g fill="#23873f">${stripes}</g><path d="M${poly([-57, -39], [57, -39], [57, 39], [-57, 39])}Z" fill="url(#nm-pool)"/>` +
      `<path d="M376 566H1224V592H376Z" fill="#1c93b8"/><path d="M496 566h120v26h-120ZM856 566h120v26h-120Z" fill="#c03a52"/><path d="M736 566h120v26h-120ZM1096 566h128v26h-128Z" fill="#c9c3d4"/>` +
      `<g fill="none" stroke="#dff2e4" stroke-width="3.4" stroke-linejoin="round">${chalk}</g>${goal(-1)}${goal(1)}${squad}<circle cx="${ax}" cy="${f(ay - 8)}" r="9" fill="#fff" stroke="#1a1f2c" stroke-width="2.5" style="animation:nm-pass 8s steps(80,end) infinite"/>` +
      `<g fill="#fff">${flashes}</g>${lamps}<g fill="#060810">${heads}</g>`,
  })
}
