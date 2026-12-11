// A garden pond seen from straight above at dusk: dark green water, lily pads around the edges,
// three of them in flower, and six koi, each with its own coat. This picture is the theme on its
// own wherever shaders do not play; where they do, tools/shaders/koi-pond-live.ts makes the koi
// really swim and come to the pointer.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, svgDoc } from './_lib.mjs'

// The pads: across, down, size, and whether it is in flower. The same as the shader's.
const PADS = [[0.07, 0.14, 100, 1], [0.17, 0.05, 70, 0], [0.045, 0.34, 62, 0], [0.93, 0.1, 92, 0], [0.84, 0.03, 62, 1], [0.95, 0.84, 100, 0], [0.86, 0.94, 72, 0], [0.08, 0.9, 82, 1], [0.2, 0.96, 60, 0]]
// Each koi: where it starts, which way it points, its size, its ground color, its patch color,
// and where it is by the end of its slow glide.
const KOI = [[400, 640, -20, 1, '#f4f1e4', '#ee4420', 260, -70], [1120, 400, 150, 1.18, '#f9b833', '#ffd766', -300, 90], [800, 700, 60, 0.84, '#f4f1e4', '#eb381a', 180, -160], [540, 320, 200, 1.06, '#f2efe4', '#f26614', -220, 120], [1250, 660, -70, 0.9, '#efede4', '#121217', 120, -200], [900, 280, 110, 1.24, '#f98024', '#f7eddb', -140, 180]]

export default function scene() {
  let css = '', pads = '', koi = ''
  PADS.forEach(([x, y, r, flower], i) => {
    const cx = x * W, cy = y * H, turn = i * 137
    // A round leaf with a notch cut to its middle, its shadow, and veins.
    const leaf = `M0 0L${f(r * Math.cos(0.3))} ${f(r * Math.sin(0.3))}A${r} ${r} 0 1 1 ${f(r * Math.cos(-0.3))} ${f(r * Math.sin(-0.3))}z`
    let veins = ''
    for (let k = 1; k < 8; k++) { const a = 0.3 + (k / 8) * (Math.PI * 2 - 0.6); veins += `M0 0L${f(r * 0.9 * Math.cos(a))} ${f(r * 0.9 * Math.sin(a))}` }
    pads += `<g transform="translate(${f(cx)} ${f(cy)}) rotate(${turn})"><path d="${leaf}" fill="#010a08" fill-opacity=".4" transform="rotate(${-turn}) translate(7 9) rotate(${turn})"/><path d="${leaf}" fill="#1c5c2e"/><path d="${leaf}" fill="none" stroke="#2f7d3c" stroke-width="5"/><path d="${veins}" stroke="#154a25" stroke-width="2" fill="none"/></g>`
    if (flower) {
      const fx = cx - r * 0.22, fy = cy - r * 0.18, s = r * 0.34
      pads += `<g transform="translate(${f(fx)} ${f(fy)})"><rect x="${f(-s)}" y="${f(-s)}" width="${f(s * 2)}" height="${f(s * 2)}" fill="#ee80a8"/><rect x="${f(-s)}" y="${f(-s)}" width="${f(s * 2)}" height="${f(s * 2)}" fill="#ee80a8" transform="rotate(45)"/><rect x="${f(-s * 0.55)}" y="${f(-s * 0.55)}" width="${f(s * 1.1)}" height="${f(s * 1.1)}" fill="#fcc7db" transform="rotate(22)"/><circle r="${f(s * 0.24)}" fill="#fac83f"/></g>`
    }
  })
  KOI.forEach(([x, y, turn, s, ground, patch, gx, gy], i) => {
    // Nose to the right: a body, a forked tail, two fins, and two patches on the back.
    const fish = `<path d="M44 0C36 -15 8 -17 -14 -10C-28 -6 -38 -2 -42 0C-38 2 -28 6 -14 10C8 17 36 15 44 0z"/>`
    const tail = `<path d="M-40 0C-52 -4 -62 -16 -70 -20C-64 -8 -64 8 -70 20C-62 16 -52 4 -40 0z" fill-opacity=".6"/><path d="M14 -13C8 -24 -4 -26 -8 -22C-2 -20 6 -16 14 -13zM14 13C8 24 -4 26 -8 22C-2 20 6 16 14 13z" fill-opacity=".55"/>`
    css += `@keyframes k-glide${i}{0%{transform:translate(0,0)}100%{transform:translate(${gx}px,${gy}px)}}`
    koi += `<g style="animation:k-glide${i} ${40 + i * 7}s steps(${(40 + i * 7) * 10},end) infinite alternate"><g transform="translate(${x} ${y}) rotate(${turn}) scale(${f(s * 1.4)})">` +
      `<g fill="#010a08" fill-opacity=".4" transform="translate(6 10)">${fish}</g><g fill="${ground}">${tail}${fish}</g>` +
      `<path d="M30 -9C22 -15 10 -14 6 -6C12 2 26 4 32 0z" fill="${patch}"/><path d="M-6 -8C-16 -9 -26 -5 -28 1C-20 6 -10 5 -4 0z" fill="${patch}"/></g></g>`
  })
  return svgDoc({
    defs: `<radialGradient id="k-water" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#0d3a3c"/><stop offset="1" stop-color="#041417"/></radialGradient>`,
    css: css + `@keyframes k-ring{0%{transform:scale(.4);opacity:.5}100%{transform:scale(1);opacity:0}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#k-water)"/>` +
      `<g fill="none" stroke="#4fb8a8" stroke-opacity=".12" stroke-width="3"><path d="M0 220C300 160 520 300 800 240S1300 180 1600 260"/><path d="M0 520C260 600 560 460 820 540S1340 600 1600 500"/><path d="M0 800C320 740 600 860 860 790S1360 740 1600 820"/></g>` +
      koi +
      `<circle cx="800" cy="500" r="120" fill="none" stroke="#bfe9e0" stroke-width="3" style="transform-origin:800px 500px;animation:k-ring 6s steps(60,end) infinite"/>` +
      pads,
  })
}
