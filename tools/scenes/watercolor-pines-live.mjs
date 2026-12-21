// A pine forest in morning mist, painted in watercolor on cream paper: four rows of pines one
// behind another, the far ones pale blue-gray and the near ones deep green, each fading into the
// mist below it, under a pale sun in a wash of peach. This picture is the theme on its own wherever
// shaders do not play; where they do, tools/shaders/watercolor-pines-live.ts paints the same
// forest live, with drifting mist and a pointer that lifts the paint. Our own artwork, vector.
// Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

// The rows, far to near: how high each stands (a share of the height), how tall its trees are, how
// far apart they stand, and its wash.
const ROWS = [
  { foot: 0.5, tall: 0.13, apart: 0.052, wash: '#a8c2cc', edge: '#93b0bb' },
  { foot: 0.38, tall: 0.19, apart: 0.07, wash: '#739ea6', edge: '#5f8c95' },
  { foot: 0.25, tall: 0.26, apart: 0.094, wash: '#3d7373', edge: '#2c5f5f' },
  { foot: 0.1, tall: 0.36, apart: 0.13, wash: '#1a4545', edge: '#0f3434' },
]

export default function scene() {
  const rnd = rng(0x71e5)
  let defs = `<radialGradient id="wp-sun" gradientUnits="userSpaceOnUse" cx="${W * 0.3}" cy="${H * 0.26}" r="${H * 0.62}"><stop offset="0" stop-color="#f6c79a" stop-opacity=".62"/><stop offset=".45" stop-color="#f6c79a" stop-opacity=".2"/><stop offset="1" stop-color="#f6c79a" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="wp-blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bcd3e6" stop-opacity=".5"/><stop offset=".45" stop-color="#bcd3e6" stop-opacity="0"/></linearGradient>` +
    `<radialGradient id="wp-fog"><stop offset="0" stop-color="#f4f4f0" stop-opacity=".8"/><stop offset="1" stop-color="#f4f4f0" stop-opacity="0"/></radialGradient>`
  let rows = ''

  // A pine as an outline: a point at the top, then tier after tier, each wider than the last and
  // drooping at its tips.
  const pine = (x, foot, tall, half) => {
    let left = '', right = ''
    for (let tier = 0; tier < 6; tier++) {
      const top = foot - tall * (1 - tier / 6), low = foot - tall * (1 - (tier + 1) / 6)
      const narrow = half * (tier / 6) * 0.5 + 2, wide2 = half * ((tier + 1) / 6) + 2
      left += `L${f(x - narrow)} ${f(top)}L${f(x - wide2)} ${f(low)}`
      right = `L${f(x + wide2)} ${f(low)}L${f(x + narrow)} ${f(top)}` + right
    }
    return `M${f(x)} ${f(foot - tall - 4)}${left}L${f(x - half * 0.2)} ${f(foot + 12)}L${f(x + half * 0.2)} ${f(foot + 12)}${right}Z`
  }

  ROWS.forEach((row, n) => {
    const foot = (1 - row.foot) * H
    let trees = ''
    for (const line of [0, 1]) {
      for (let x = -row.apart * H * (0.5 + line * 0.5); x < W + row.apart * H; x += row.apart * H) {
        const own = rnd(), ground = foot - 22 * Math.sin((x / H) * 2 + n)
        trees += pine(x + (rnd() - 0.5) * row.apart * H * 0.3, ground + 10, row.tall * H * (0.45 + 0.55 * own) * (line ? 0.8 : 1), row.apart * H * 0.46)
      }
    }
    let ground = `M0 ${H}`
    for (let x = 0; x <= W; x += 40) ground += `L${x} ${f(foot - 22 * Math.sin((x / H) * 2 + n))}`
    defs += `<linearGradient id="wp-r${n}" gradientUnits="userSpaceOnUse" x1="0" y1="${f(foot - row.tall * H)}" x2="0" y2="${f(foot + 0.2 * H)}"><stop offset="0" stop-color="${row.wash}"/><stop offset="${f((row.tall * H + 10) / (row.tall * H + 0.2 * H))}" stop-color="${row.wash}" stop-opacity=".92"/><stop offset="1" stop-color="${row.wash}" stop-opacity="0"/></linearGradient>`
    rows += `<path d="${ground}L${W} ${H}Z" fill="url(#wp-r${n})"/><path d="${trees}" fill="url(#wp-r${n})"/>`
    // Mist at the foot of the row, drifting slowly.
    const secs = onTick(70 + n * 14)
    rows += `<g style="animation:wp-drift ${secs}s steps(${Math.round(secs / 2)},end) -${onTick(rnd() * secs)}s infinite">` +
      [0, 1, 2, 3].map((k) => `<ellipse cx="${f(-200 + k * 620 + rnd() * 200)}" cy="${f(foot + 0.06 * H)}" rx="${f(330 + rnd() * 160)}" ry="${f(46 + rnd() * 26)}" fill="url(#wp-fog)"/>`).join('') + '</g>'
  })

  // Spatters flicked from the brush, and two birds.
  let spatter = ''
  for (let i = 0; i < 34; i++) spatter += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H * 0.5)}" r="${f(1 + rnd() * 2.6)}"/>`
  const bird = (x, y, secs) => `<g style="animation:wp-fly ${secs}s steps(${Math.round(secs * 2)},end) -${onTick(rnd() * secs)}s infinite"><path d="M${x - 14} ${y - 8}L${x} ${y}L${x + 14} ${y - 8}" fill="none" stroke="#4d5c66" stroke-width="2.6" stroke-linecap="round" stroke-opacity=".7"/></g>`

  return svgDoc({
    defs,
    css: `@keyframes wp-drift{from{transform:translateX(-160px)}to{transform:translateX(160px)}}@keyframes wp-fly{from{transform:translateX(-200px)}to{transform:translateX(${W + 200}px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="#f8f4eb"/><rect width="${W}" height="${H}" fill="url(#wp-blue)"/><rect width="${W}" height="${H}" fill="url(#wp-sun)"/>` +
      `<circle cx="${W * 0.3}" cy="${H * 0.26}" r="${H * 0.058}" fill="#fdf3d6" stroke="#eebf95" stroke-width="3" stroke-opacity=".5"/>` +
      bird(0, 170, onTick(110)) + bird(60, 215, onTick(110)) +
      rows + `<g fill="#336161" fill-opacity=".5">${spatter}</g>`,
  })
}
