// A dry garden at night: sand combed in straight rows that wrap into rings around each stone,
// moonlight pooling at the upper right, a lantern's warm glow from the left, petals drifting
// across, and a cloud's shadow passing. This picture is the theme on its own wherever shaders do
// not play; where they do, tools/shaders/zen-garden.ts draws the same garden live and lets the
// pointer comb rings into the sand. Our own artwork, vector. Every change lands on the 0.1 s tick.
import { H, W, f, svgDoc } from './_lib.mjs'

const GROOVE = 14
// The same stones as the shader: x and y as shares of the window (y from the bottom), radius.
const STONES = [[0.11, 0.3, 50], [0.185, 0.215, 26], [0.87, 0.66, 64], [0.8, 0.745, 30], [0.935, 0.2, 34], [0.32, 0.87, 23]]

export default function scene() {
  let rings = '', stones = ''
  STONES.forEach(([sx, sy, r], n) => {
    const cx = f(sx * W), cy = f((1 - sy) * H)
    // The rings cover the straight rows around the stone, then the stone and its shadow sit on top.
    rings += `<circle cx="${cx}" cy="${cy}" r="${r + GROOVE * 4.4}" fill="#56627c"/>`
    for (let k = 4; k >= 1; k--) rings += `<ellipse cx="${cx}" cy="${cy}" rx="${f(r + GROOVE * (k - 0.25))}" ry="${f((r + GROOVE * (k - 0.25)) * 0.82)}" fill="none" stroke="#8c98b0" stroke-width="5"/><ellipse cx="${cx}" cy="${cy}" rx="${f(r + GROOVE * (k - 0.75))}" ry="${f((r + GROOVE * (k - 0.75)) * 0.82)}" fill="none" stroke="#3c4762" stroke-width="5"/>`
    stones += `<ellipse cx="${f(cx + r * 0.3)}" cy="${f(cy + r * 0.3)}" rx="${f(r * 1.1)}" ry="${f(r * 0.9)}" fill="#1c2236" opacity=".42"/>` +
      `<path d="M${f(cx - r)} ${cy}C${f(cx - r)} ${f(cy - r * 0.72)} ${f(cx - r * 0.3)} ${f(cy - r * (0.86 + (n % 3) * 0.05))} ${f(cx + r * 0.2)} ${f(cy - r * 0.8)}C${f(cx + r * 0.8)} ${f(cy - r * 0.7)} ${f(cx + r * 1.02)} ${f(cy - r * 0.2)} ${f(cx + r)} ${f(cy + r * 0.2)}C${f(cx + r * 0.9)} ${f(cy + r * 0.78)} ${f(cx + r * 0.2)} ${f(cy + r * 0.84)} ${f(cx - r * 0.3)} ${f(cy + r * 0.8)}C${f(cx - r * 0.8)} ${f(cy + r * 0.74)} ${f(cx - r)} ${f(cy + r * 0.4)} ${f(cx - r)} ${cy}Z" fill="url(#z-stone)"/>` +
      `<path d="M${f(cx - r * 0.86)} ${f(cy + r * 0.62)}Q${cx} ${f(cy + r * 1.02)} ${f(cx + r * 0.84)} ${f(cy + r * 0.5)}" fill="none" stroke="#3e6a4c" stroke-width="6" stroke-dasharray="14 9 6 12" stroke-linecap="round" opacity=".8"/>`
  })
  // Petals, each in a lane of its own, drifting down and to the left.
  let petals = ''
  ;[[0.2, 0.12, 64], [0.55, 0.3, 52], [0.9, 0.18, 74], [0.4, 0.62, 58], [0.75, 0.55, 68], [1.05, 0.72, 82]].forEach(([px, py, secs], i) => {
    petals += `<g style="animation:z-drift ${secs}s steps(${secs * 5},end) -${(i * 9.3).toFixed(1)}s infinite"><ellipse cx="${f(px * W)}" cy="${f(py * H)}" rx="9" ry="5.5" fill="#f4bccb" transform="rotate(${-30 + i * 22} ${f(px * W)} ${f(py * H)})"/></g>`
  })

  return svgDoc({
    defs:
      `<pattern id="z-rows" width="${W}" height="${GROOVE}" patternUnits="userSpaceOnUse"><rect width="${W}" height="${GROOVE}" fill="#56627c"/><rect y="1" width="${W}" height="5" fill="#8c98b0"/><rect y="8" width="${W}" height="5" fill="#3c4762"/></pattern>` +
      `<radialGradient id="z-stone" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#70788c"/><stop offset=".55" stop-color="#3a4052"/><stop offset="1" stop-color="#181c28"/></radialGradient>` +
      `<radialGradient id="z-moon" cx=".78" cy=".18" r=".7"><stop offset="0" stop-color="#dfe8ff" stop-opacity=".3"/><stop offset=".6" stop-color="#dfe8ff" stop-opacity="0"/><stop offset="1" stop-color="#0a0e1c" stop-opacity=".3"/></radialGradient>` +
      `<radialGradient id="z-lamp" cx="0" cy=".5" r=".42"><stop offset="0" stop-color="#ffb060" stop-opacity=".42"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="z-cloud"><stop offset="0" stop-color="#0a0e1c" stop-opacity=".26"/><stop offset="1" stop-color="#0a0e1c" stop-opacity="0"/></radialGradient>`,
    css: `@keyframes z-drift{0%{transform:translate(260px,-200px)}100%{transform:translate(-1500px,640px)}}@keyframes z-pass{0%{transform:translate(-900px,0)}100%{transform:translate(2100px,120px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#z-rows)"/>` + rings + stones +
      `<g style="animation:z-pass 180s steps(360,end) -40s infinite"><ellipse cx="0" cy="420" rx="620" ry="380" fill="url(#z-cloud)"/></g>` +
      `<rect width="${W}" height="${H}" fill="url(#z-moon)"/><rect width="${W}" height="${H}" fill="url(#z-lamp)"/>` + petals,
  })
}
