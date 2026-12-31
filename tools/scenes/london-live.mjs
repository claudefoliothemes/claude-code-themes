// London Live's picture for wherever its shader (tools/shaders/london-live.ts) does not play:
// the same rainy evening on the Thames from the same measures, as flat shapes. Big Ben with a
// clock that keeps this computer's time, the London Eye, Westminster Bridge and a red bus on
// it, the Palace of Westminster, the City's towers, the Shard, Tower Bridge with a black cab
// crossing, a river boat, two old lamps, and a red telephone box. Rain falls, rings open on the
// river, the lamps waver, the wheel turns, and the bell's glow comes and goes, all in steps on
// the shared 0.1 s tick. The hour hand runs a 24-hour cycle built to start at noon, and the
// theme's render hook swaps that start (CLOCK_MARK) for the local time.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const CLOCK_MARK = '-43200.01s' // noon, replaced at render time; must match build-themes.mjs
// As in the shader.
const WATER = 0.34
const BANK = 0.362
const QUAY = 0.094
const DECK = 0.392
const SPAN = 0.086
const SHIFT = 0.02
const BEN_X = 0.186
const FACE_Y = 0.648
const FACE_R = 0.0185
const EYE_X = -0.02
const EYE_Y = 0.522
const EYE_R = 0.142
const TOWER_A = 0.05
const TOWER_B = 0.206
const TOWER_HALF = 0.028
const ROAD = 0.384
const SHARD_X = 0.118
const LAMP_L = 0.118
const LAMP_R = 0.142
const BOX_X = 0.052
const WIDE = W / H
// Across the whole window, from the sidebar's edge, and from the right edge: all in window heights.
const XA = (x) => x * H
const XL = (x) => 0.165 * W + x * H
const XR = (x) => W - x * H
const Y = (v) => H - v * H
const col = (r, g, b) => '#' + [r, g, b].map((c) => Math.round(255 * Math.min(1, Math.max(0, c))).toString(16).padStart(2, '0')).join('')
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
// A box from its left and right edges (in points) and its foot and top (as heights).
const bar = (x0, x1, v0, v1) => `M${f(x0)} ${f(Y(v1))}H${f(x1)}V${f(Y(v0))}H${f(x0)}z`
const pts = (list) => 'M' + list.map((q) => `${f(q[0])} ${f(q[1])}`).join('L') + 'z'
const INK = col(0.06, 0.06, 0.07)
const GILT = col(0.62, 0.46, 0.2)
const SLATE = col(0.13, 0.12, 0.14)
const WARM = col(1, 0.82, 0.5)
const COOL = col(0.72, 0.86, 1)
const BLUE = col(0.42, 0.7, 1)

export default function scene() {
  const rnd = rng(0x10d0)
  const sea = Y(WATER)
  const wall = Y(QUAY)

  // Low cloud, lit from below: orange near the roofs, violet higher.
  let clouds = ''
  for (let i = 0; i < 12; i++) {
    const v = 0.4 + rnd() * 0.45
    const low = clamp((0.8 - v) / 0.38, 0, 1)
    clouds += `<ellipse cx="${f(rnd() * W)}" cy="${f(Y(v))}" rx="${f(150 + rnd() * 260)}" ry="${f(14 + rnd() * 30)}" fill="${col(0.25 + 0.49 * low, 0.16 + 0.24 * low, 0.32 - 0.04 * low)}" opacity="${f(0.1 + 0.16 * rnd())}"/>`
  }

  // The far bank's ordinary roofs, with a few lit windows, and the river wall under them.
  let roofs = ''
  let panes = ''
  for (let n = 0; n * 52 < W; n++) {
    const tall = 0.03 + 0.085 * rnd() * rnd() + 0.02 * rnd()
    roofs += bar(n * 52 + 1, n * 52 + 51, BANK, BANK + tall)
    for (let x = n * 52 + 7; x < n * 52 + 44; x += 9) for (let v = BANK + 0.008; v < BANK + tall - 0.012; v += 0.011) if (rnd() > 0.72) panes += `M${f(x)} ${f(Y(v))}h4v-5h-4z`
  }

  // The Palace of Westminster: a long river front under a row of pinnacles, buttresses, two
  // rows of tall windows, the Central Tower's spire, and the Victoria Tower.
  const roofY = Y(BANK + 0.082)
  let front = `M${f(XL(0.215))} ${f(Y(BANK))}V${f(roofY)}`
  let ribs = ''
  let lit = ''
  let dark = ''
  for (let n = 0; n < 48; n++) {
    const x = XL(0.215) + n * 12.5
    front += 'l1 -12l1 12h10.5'
    ribs += `M${f(x)} ${f(roofY)}h2V${f(Y(BANK))}h-2z`
    for (const [v0, v1] of [[0.012, 0.034], [0.044, 0.07]]) {
      const pane = `M${f(x + 5)} ${f(Y(BANK + v1))}h4.7V${f(Y(BANK + v0))}h-4.7z`
      if (rnd() > 0.6) lit += pane
      else dark += pane
    }
  }
  front += `V${f(Y(BANK))}z`
  const palace =
    `<path d="${front}" fill="url(#ldGold)"/><path d="${ribs}" fill="${col(0.86, 0.64, 0.3)}" opacity=".6"/>` +
    `<path d="${dark}" fill="${col(0.2, 0.13, 0.07)}"/><path d="${lit}" fill="${col(1, 0.82, 0.48)}"/>` +
    `<path d="${bar(XL(0.484), XL(0.516), BANK + 0.07, BANK + 0.108)}${pts([[XL(0.484), Y(BANK + 0.108)], [XL(0.5), Y(BANK + 0.238)], [XL(0.516), Y(BANK + 0.108)]])}" fill="${col(0.5, 0.36, 0.17)}"/>` +
    `<path d="${bar(XL(0.734), XL(0.806), BANK, BANK + 0.25)}${bar(XL(0.727), XL(0.741), BANK, BANK + 0.275)}${bar(XL(0.799), XL(0.813), BANK, BANK + 0.275)}` +
    `${pts([[XL(0.727), Y(BANK + 0.275)], [XL(0.734), Y(BANK + 0.297)], [XL(0.741), Y(BANK + 0.275)]])}${pts([[XL(0.799), Y(BANK + 0.275)], [XL(0.806), Y(BANK + 0.297)], [XL(0.813), Y(BANK + 0.275)]])}" fill="url(#ldGold)"/>` +
    `<path d="M${f(XL(0.77))} ${f(Y(BANK + 0.25))}V${f(Y(BANK + 0.3))}" stroke="${col(0.3, 0.26, 0.2)}" stroke-width="2.4"/>`

  // A long stone building under the wheel, and the London Eye: rim, cables, hub, legs, and
  // capsules that go round very slowly.
  const ex = XL(EYE_X)
  const ey = Y(EYE_Y)
  const er = EYE_R * H
  let hallPanes = ''
  for (let x = 6; x < XL(0.03) - 8; x += 9) for (let v = BANK + 0.01; v < BANK + 0.062; v += 0.011) if (rnd() > 0.6) hallPanes += `M${f(x)} ${f(Y(v))}h4v-5h-4z`
  let cables = ''
  let capsules = ''
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * 2 * Math.PI
    cables += `M${f(ex)} ${f(ey)}L${f(ex + (er - 9) * Math.cos(a))} ${f(ey + (er - 9) * Math.sin(a))}`
    capsules += `<circle cx="${f(ex + (er + 5.5) * Math.cos(a))}" cy="${f(ey + (er + 5.5) * Math.sin(a))}" r="3.4"/>`
  }
  const turn = 83
  const eye =
    `<path d="${bar(0, XL(0.03), BANK, BANK + 0.074)}" fill="${col(0.2, 0.165, 0.13)}"/><path d="${hallPanes}" fill="${WARM}" opacity=".85"/>` +
    `<circle cx="${f(ex)}" cy="${f(ey)}" r="${f(er + 70)}" fill="url(#ldEye)"/>` +
    `<path d="M${f(ex)} ${f(ey)}L${f(ex - 58)} ${f(Y(BANK))}M${f(ex)} ${f(ey)}L${f(ex + 58)} ${f(Y(BANK))}" stroke="${col(0.42, 0.47, 0.56)}" stroke-width="5.2"/>` +
    `<path d="${cables}" stroke="${col(0.55, 0.68, 0.9)}" stroke-width="1" opacity=".4"/>` +
    `<circle cx="${f(ex)}" cy="${f(ey)}" r="${f(er)}" fill="none" stroke="${col(0.62, 0.8, 1)}" stroke-width="3.6"/>` +
    `<circle cx="${f(ex)}" cy="${f(ey)}" r="${f(er - 9)}" fill="none" stroke="${col(0.62, 0.8, 1)}" stroke-width="2" opacity=".7"/>` +
    `<circle cx="${f(ex)}" cy="${f(ey)}" r="7.5" fill="${col(0.8, 0.88, 1)}"/>` +
    `<g fill="${col(0.85, 0.94, 1)}" style="transform-box:view-box;transform-origin:${f(ex)}px ${f(ey)}px;animation:ld-turn ${turn}s steps(${turn},end) infinite">${capsules}</g>`

  // Westminster Bridge: green iron arches on stone piers, a parapet, and lamps over the piers.
  const end = XL(0.16)
  let arches = ''
  let piers = ''
  let posts = ''
  let globes = ''
  let halos = ''
  let streaks = ''
  for (let k = 0; k < 6; k++) {
    const cx = XA((k + 0.5) * SPAN - SHIFT)
    const half = 0.43 * SPAN * H
    if (cx - half < end) arches += `M${f(cx - half)} ${f(sea)}A${f(half)} ${f((DECK - 0.017 - WATER) * H)} 0 0 1 ${f(Math.min(cx + half, end))} ${f(sea)}z`
    const px = XA(k * SPAN - SHIFT)
    if (px < 0 || px > end) continue
    piers += bar(px - 6, px + 6, WATER, DECK - 0.013)
    posts += `M${f(px)} ${f(Y(DECK))}v-23`
    globes += `<circle cx="${f(px)}" cy="${f(Y(DECK + 0.027))}" r="3.4"/><circle cx="${f(px - 6.2)}" cy="${f(Y(DECK + 0.0215))}" r="2.7"/><circle cx="${f(px + 6.2)}" cy="${f(Y(DECK + 0.0215))}" r="2.7"/>`
    halos += `<circle cx="${f(px)}" cy="${f(Y(DECK + 0.026))}" r="24" fill="url(#ldLamp)"/>`
    streaks += `<ellipse cx="${f(px)}" cy="${f(sea + 78)}" rx="6" ry="78" fill="url(#ldStreak)"/>`
  }
  const bridge =
    `<path d="${bar(0, end, WATER, DECK)}" fill="${col(0.1, 0.22, 0.15)}"/><path d="${arches}" fill="${col(0.03, 0.04, 0.05)}" stroke="${col(0.3, 0.54, 0.34)}" stroke-width="3"/>` +
    `<path d="${piers}" fill="${col(0.36, 0.33, 0.29)}"/><path d="${bar(0, end, DECK - 0.011, DECK)}" fill="${col(0.15, 0.3, 0.2)}"/><path d="${bar(0, end, DECK - 0.0026, DECK)}" fill="${col(0.34, 0.5, 0.36)}"/>`
  const bridgeLamps = `${halos}<path d="${posts}" stroke="${col(0.1, 0.17, 0.13)}" stroke-width="2.4"/><g fill="${col(1, 0.93, 0.72)}" style="animation:ld-waver 2.3s steps(23,end) infinite alternate">${globes}</g>`

  // A red double-decker crossing the bridge; the tower and the palace hide it at the far end.
  // It rests where it stands when the picture first shows, so it is in view with motion off; so
  // do the cab and the river boat.
  let busPanes = ''
  for (let i = 0; i < 8; i++) {
    busPanes += `M${f(-30.7 + i * 8)} -26.5h5.4v7h-5.4z`
    if (i < 7) busPanes += `M${f(-30.7 + i * 8)} -15.5h5.4v7.5h-5.4z`
  }
  const bus =
    `<g style="animation:ld-bus 60s steps(600,end) -31s infinite"><g transform="translate(${f(XA(-0.08) + 387)} ${f(Y(DECK + 0.001))})">` +
    `<path d="M-32 -31.5h64v29h-64z" fill="${col(0.74, 0.07, 0.055)}"/><path d="M-32 -31.5h64v2.5h-64z" fill="${col(0.5, 0.05, 0.045)}"/>` +
    `<path d="${busPanes}" fill="${col(1, 0.9, 0.62)}"/><circle cx="-20" cy="-3.5" r="3.6" fill="${INK}"/><circle cx="20" cy="-3.5" r="3.6" fill="${INK}"/>` +
    `<circle cx="33" cy="-6" r="6" fill="url(#ldLamp)"/></g></g>`

  // Big Ben: the paneled shaft, the clock stage and its face, the belfry, a roof in two steps
  // with a lantern between them, and a finial. The hands keep the real time.
  const bx = XL(BEN_X)
  const by = Y(BANK)
  const fy = Y(FACE_Y)
  let panels = ''
  for (let i = 0; i < 5; i++) panels += bar(bx - 27 + (i + 0.22) * 10.8, bx - 27 + (i + 0.78) * 10.8, BANK, BANK + 0.246)
  let courses = ''
  for (let i = 1; i < 4; i++) courses += bar(bx - 27, bx + 27, BANK + i * 0.062, BANK + i * 0.062 + 0.0045)
  let louvers = ''
  for (let i = 0; i < 7; i++) louvers += bar(bx - 30.5 + (i + 0.26) * 8.72, bx - 30.5 + (i + 0.74) * 8.72, BANK + 0.329, BANK + 0.349)
  let slots = ''
  for (let i = 0; i < 4; i++) slots += bar(bx - 17.2 + (i + 0.28) * 8.6, bx - 17.2 + (i + 0.72) * 8.6, BANK + 0.402, BANK + 0.418)
  let marks = ''
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * Math.PI
    marks += `M${f(bx + 13.4 * Math.sin(a))} ${f(fy - 13.4 * Math.cos(a))}L${f(bx + 17 * Math.sin(a))} ${f(fy - 17 * Math.cos(a))}`
  }
  const ben =
    `<path d="${bar(bx - 27, bx + 27, BANK - 0.004, BANK + 0.25)}" fill="url(#ldGold)"/><path d="${panels}" fill="${col(0.3, 0.2, 0.08)}" opacity=".3"/>` +
    `<path d="${courses}" fill="${col(0.95, 0.72, 0.36)}" opacity=".7"/>` +
    `<path d="${bar(bx - 32.5, bx + 32.5, BANK + 0.246, BANK + 0.325)}" fill="${col(0.72, 0.52, 0.24)}"/>` +
    `<path d="${bar(bx - 34, bx + 34, BANK + 0.246, BANK + 0.2495)}${bar(bx - 34, bx + 34, BANK + 0.3215, BANK + 0.325)}" fill="${col(0.4, 0.28, 0.12)}"/>` +
    `<circle cx="${f(bx)}" cy="${f(fy)}" r="62" fill="url(#ldFace)"/>` +
    `<circle cx="${f(bx)}" cy="${f(fy)}" r="62" fill="url(#ldFace)" opacity="0" style="animation:ld-toll 80s steps(800,end) infinite"/>` +
    `<circle cx="${f(bx)}" cy="${f(fy)}" r="${f(FACE_R * H + 4.2)}" fill="${col(0.36, 0.26, 0.1)}"/><circle cx="${f(bx)}" cy="${f(fy)}" r="${f(FACE_R * H)}" fill="${col(1, 0.94, 0.76)}"/>` +
    `<circle cx="${f(bx)}" cy="${f(fy)}" r="11.6" fill="none" stroke="${col(0.36, 0.28, 0.18)}" stroke-width="1"/><path d="${marks}" stroke="${col(0.14, 0.1, 0.07)}" stroke-width="1.8"/>` +
    `<g transform="translate(${f(bx)} ${f(fy)})" stroke="${col(0.07, 0.055, 0.05)}" stroke-linecap="round">` +
    `<path d="M0 0V-9.8" stroke-width="3.6" style="animation:ld-hour 86400s steps(1440,end) ${CLOCK_MARK} infinite"/>` +
    `<path d="M0 0V-15.8" stroke-width="2.4" style="animation:ld-minute 3600s steps(60,end) ${CLOCK_MARK} infinite"/><circle r="2.2" fill="${col(0.07, 0.055, 0.05)}" stroke="none"/></g>` +
    `<path d="${bar(bx - 30.5, bx + 30.5, BANK + 0.325, BANK + 0.354)}" fill="${col(0.58, 0.42, 0.19)}"/><path d="${louvers}" fill="${col(1, 0.8, 0.42)}"/>` +
    `<path d="${pts([[bx - 31.5, Y(BANK + 0.354)], [bx - 17.5, Y(BANK + 0.396)], [bx + 17.5, Y(BANK + 0.396)], [bx + 31.5, Y(BANK + 0.354)]])}" fill="${SLATE}" stroke="${GILT}" stroke-width="2"/>` +
    `<path d="${bar(bx - 17.2, bx + 17.2, BANK + 0.396, BANK + 0.424)}" fill="${GILT}"/><path d="${slots}" fill="${col(1, 0.86, 0.5)}"/>` +
    `<path d="${pts([[bx - 18, Y(BANK + 0.424)], [bx, Y(BANK + 0.49)], [bx + 18, Y(BANK + 0.424)]])}" fill="${SLATE}" stroke="${GILT}" stroke-width="2"/>` +
    `<path d="M${f(bx)} ${f(Y(BANK + 0.488))}V${f(Y(BANK + 0.507))}" stroke="${col(0.72, 0.56, 0.26)}" stroke-width="2.2"/><circle cx="${f(bx)}" cy="${f(Y(BANK + 0.499))}" r="2.8" fill="${col(0.82, 0.64, 0.3)}"/>`

  // The City's towers: a slab, a wedge, one that widens toward its top, and a rounded one with
  // a diamond lattice.
  const hy = (v) => Y(BANK + v)
  const walkie = []
  for (let i = 0; i <= 8; i++) walkie.push([XR(0.385) - 19 - 11 * (i / 8) * (i / 8), hy((0.19 * i) / 8)])
  for (let i = 0; i <= 6; i++) walkie.push([XR(0.385) - 30 + i * 10, hy(0.19 + 0.011 * (1 - ((i - 3) / 3) * ((i - 3) / 3)))])
  for (let i = 8; i >= 0; i--) walkie.push([XR(0.385) + 19 + 11 * (i / 8) * (i / 8), hy((0.19 * i) / 8)])
  const girth = (t) => 27 * Math.sqrt(Math.max(1 - t * t * t, 0)) * (0.8 + 0.2 * Math.sin(Math.PI * clamp(t * 1.5, 0, 1)))
  const gx = XR(0.292)
  const gherkin = []
  for (let i = 0; i <= 16; i++) gherkin.push([gx - girth(i / 16), hy((0.235 * i) / 16)])
  for (let i = 16; i >= 0; i--) gherkin.push([gx + girth(i / 16), hy((0.235 * i) / 16)])
  let weave = ''
  for (let i = -4; i < 16; i++) {
    const t0 = clamp(i / 16, 0, 1)
    const t1 = clamp((i + 5) / 16, 0, 1)
    if (t1 <= t0) continue
    weave += `M${f(gx - girth(t0))} ${f(hy(0.235 * t0))}L${f(gx + girth(t1))} ${f(hy(0.235 * t1))}M${f(gx + girth(t0))} ${f(hy(0.235 * t0))}L${f(gx - girth(t1))} ${f(hy(0.235 * t1))}`
  }
  let offices = ''
  const office = (x0, x1, top, edge) => {
    for (let x = x0 + 3; x < x1 - 4; x += 5) for (let v = 0.008; v < top - 0.008; v += 0.0062) if (rnd() > 0.72 && (!edge || edge(x, v))) offices += `M${f(x)} ${f(hy(v))}h3v-3h-3z`
  }
  office(XR(0.57), XR(0.515), 0.3)
  office(XR(0.497), XR(0.435), 0.27, (x, v) => x < XR(0.435 + 0.058 * (v / 0.27)) - 4)
  office(XR(0.385) - 19, XR(0.385) + 19, 0.19)
  const towers =
    `<path d="${bar(XR(0.57), XR(0.515), BANK, BANK + 0.3)}${pts([[XR(0.497), hy(0)], [XR(0.497), hy(0.27)], [XR(0.493), hy(0.27)], [XR(0.435), hy(0)]])}${pts(walkie)}" fill="${col(0.07, 0.095, 0.14)}"/>` +
    `<path d="${offices}" fill="${COOL}" opacity=".8"/><path d="${pts(gherkin)}" fill="${col(0.06, 0.1, 0.13)}"/>` +
    `<path d="${weave}" stroke="${col(0.5, 0.82, 0.76)}" stroke-width="1.5" opacity=".55" fill="none"/>`

  // The Shard: two glass faces that narrow to a broken point, lit floors, and its lit top.
  const sx = XR(SHARD_X)
  let floors = ''
  for (let i = 0; i < 70; i++) {
    const st = 0.03 + 0.83 * rnd()
    const half = 60 * (1 - st)
    const x = sx - half + rnd() * (half * 1.86 - 12)
    floors += `M${f(x)} ${f(hy(0.57 * st))}h${f(8 + rnd() * 6)}v-3.6h-${f(8 + rnd() * 6)}z`
  }
  const shard =
    `<path d="${pts([[sx - 60, hy(0)], [sx - 0.6, hy(0.57)], [sx - 0.6, hy(0)]])}" fill="${col(0.066, 0.098, 0.148)}"/>` +
    `<path d="${pts([[sx + 0.6, hy(0)], [sx + 0.6, hy(0.53)], [sx + 2.3, hy(0.544)], [sx + 51.6, hy(0)]])}" fill="${col(0.1, 0.148, 0.224)}"/>` +
    `<path d="${floors}" fill="${col(0.8, 0.9, 1)}" opacity=".5"/>` +
    `<path d="${pts([[sx - 8.4, hy(0.49)], [sx - 0.6, hy(0.57)], [sx - 0.6, hy(0.49)]])}${pts([[sx + 0.6, hy(0.49)], [sx + 0.6, hy(0.53)], [sx + 2.3, hy(0.544)], [sx + 7.2, hy(0.49)]])}" fill="${col(0.8, 0.92, 1)}"/>` +
    `<circle cx="${f(sx)}" cy="${f(hy(0.555))}" r="46" fill="url(#ldPoint)"/>`

  // Tower Bridge: chains and side spans, the lifting road, the piers, two towers with corner
  // turrets and steep roofs, and the high walkways.
  const ta = XR(TOWER_A)
  const tb = XR(TOWER_B)
  const ry = Y(ROAD)
  const ty = (v) => Y(ROAD + v)
  const leftIn = tb - 28
  let rods = ''
  let braces = `M${f(leftIn)} ${f(ty(0.172))}`
  for (let i = 1; i <= 15; i++) {
    const s = i / 15.2
    const x = leftIn - 190 * s
    const low = 0.014 + 0.148 * (1 - s) * (1 - s)
    rods += `M${f(x)} ${f(ry)}V${f(ty(low))}`
    braces += `L${f(x)} ${f(ty(i % 2 ? low : 0.03 + 0.142 * (1 - s)))}`
  }
  const chains =
    `<path d="M${f(leftIn)} ${f(ty(0.162))}Q${f(leftIn - 95)} ${f(ty(0.014))} ${f(leftIn - 190)} ${f(ty(0.014))}M${f(leftIn)} ${f(ty(0.172))}L${f(leftIn - 190)} ${f(ty(0.03))}` +
    `M${f(ta + 28)} ${f(ty(0.162))}L${W} ${f(ty(0.13))}M${f(ta + 28)} ${f(ty(0.172))}L${W} ${f(ty(0.155))}" stroke="${BLUE}" stroke-width="4" fill="none"/>` +
    `<path d="${rods}${braces}" stroke="${BLUE}" stroke-width="1.6" fill="none" opacity=".6"/>`
  const road =
    `<path d="${bar(leftIn - 210, leftIn, ROAD - 0.011, ROAD)}${bar(ta + 28, W, ROAD - 0.011, ROAD)}M${f(tb + 28)} ${f(ry)}H${f(ta - 28)}V${f(ry + 21)}Q${f((ta + tb) / 2)} ${f(ry - 1)} ${f(tb + 28)} ${f(ry + 21)}z" fill="${col(0.2, 0.34, 0.52)}"/>` +
    `<path d="M${f(leftIn - 210)} ${f(ry + 1.5)}H${W}" stroke="${col(0.5, 0.72, 0.95)}" stroke-width="3"/>` +
    `<path d="M${f(leftIn - 200)} ${f(ry - 6)}H${W}" stroke="${col(1, 0.86, 0.6)}" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.1 19" style="animation:ld-waver 2.9s steps(29,end) infinite alternate"/>` +
    `<path d="${bar(leftIn - 214, leftIn - 186, WATER, ROAD + 0.062)}" fill="${col(0.5, 0.47, 0.4)}"/>`
  const tower = (x) => {
    let slits = ''
    for (let i = 1; i < 4; i++) slits += bar(x - 14.2, x - 9.8, ROAD + (i + 0.3) * 0.048, ROAD + (i + 0.78) * 0.048) + bar(x + 9.8, x + 14.2, ROAD + (i + 0.3) * 0.048, ROAD + (i + 0.78) * 0.048)
    let bands = ''
    for (let i = 1; i < 4; i++) bands += bar(x - 28, x + 28, ROAD + i * 0.048, ROAD + i * 0.048 + 0.0034)
    return (
      `<path d="${bar(x - 38, x + 38, WATER, ROAD)}" fill="${col(0.45, 0.42, 0.36)}"/><path d="${bar(x - 38, x + 38, WATER, WATER + 0.007)}" fill="${col(0.2, 0.2, 0.2)}"/>` +
      `<path d="${bar(x - 28, x + 28, ROAD, ROAD + 0.19)}" fill="url(#ldStone)"/><path d="${bands}${bar(x - 28, x + 28, ROAD + 0.142, ROAD + 0.147)}" fill="${col(0.96, 0.92, 0.8)}" opacity=".7"/>` +
      `<path d="${pts([[x - 11, ry], [x - 11, ty(0.0295)], [x, ty(0.046)], [x + 11, ty(0.0295)], [x + 11, ry]])}" fill="${col(0.06, 0.06, 0.08)}"/><path d="${slits}" fill="${col(0.2, 0.18, 0.17)}"/>` +
      `<path d="${bar(x - 33.5, x - 22.5, ROAD, ROAD + 0.215)}${bar(x + 22.5, x + 33.5, ROAD, ROAD + 0.215)}" fill="url(#ldStone)"/><path d="${bar(x - 33.5, x - 22.5, ROAD, ROAD + 0.215)}${bar(x + 22.5, x + 33.5, ROAD, ROAD + 0.215)}" fill="#fff" opacity=".12"/>` +
      `<path d="${pts([[x - 34.2, ty(0.215)], [x - 28, ty(0.237)], [x - 21.8, ty(0.215)]])}${pts([[x + 21.8, ty(0.215)], [x + 28, ty(0.237)], [x + 34.2, ty(0.215)]])}" fill="${col(0.3, 0.37, 0.47)}"/>` +
      `<path d="${pts([[x - 21, ty(0.19)], [x, ty(0.262)], [x + 21, ty(0.19)]])}" fill="${col(0.2, 0.27, 0.38)}"/>` +
      `<path d="M${f(x)} ${f(ty(0.256))}V${f(ty(0.277))}" stroke="${col(0.72, 0.62, 0.36)}" stroke-width="2.2"/><circle cx="${f(x)}" cy="${f(ty(0.2775))}" r="2.4" fill="${col(0.86, 0.72, 0.4)}"/>`
    )
  }
  let lattice = `M${f(tb + 28)} ${f(ty(0.15))}`
  for (let i = 1; i <= 12; i++) lattice += `L${f(tb + 28 + (i * (ta - tb - 56)) / 12)} ${f(ty(i % 2 ? 0.173 : 0.15))}`
  const walkways =
    `<path d="M${f(tb + 28)} ${f(ty(0.15))}H${f(ta - 28)}M${f(tb + 28)} ${f(ty(0.173))}H${f(ta - 28)}" stroke="${col(0.56, 0.8, 1)}" stroke-width="4"/>` +
    `<path d="${lattice}" stroke="${col(0.56, 0.8, 1)}" stroke-width="1.8" fill="none" opacity=".75"/>`
  // A black cab crossing; the towers hide it as it passes through them.
  const cab =
    `<g style="animation:ld-cab 40s steps(400,end) -6.6s infinite"><g transform="translate(${f(XR(-0.04) - 139)} ${f(ry)})">` +
    `<path d="M-15.5 -1v-7h4.5l3.5 -4.5h13l3.5 4.5h6.5v7z" fill="${col(0.035, 0.035, 0.045)}"/><path d="M-6.6 -8h5.2v-3h-3.2zM0 -8h6.6l-2 -3h-4.6z" fill="${col(0.35, 0.4, 0.5)}"/>` +
    `<circle cx="-1" cy="-14" r="1.8" fill="${col(1, 0.7, 0.2)}"/><circle cx="-16.5" cy="-5" r="4.6" fill="url(#ldLamp)"/><circle cx="16" cy="-5" r="1.7" fill="${col(1, 0.15, 0.1)}"/></g></g>`

  // What the river holds of all that: the brightest things, laid in faintly and fading down, the
  // lamps' light drawn out long, a few glints, and the rain's rings.
  const mirror =
    `<path d="${bar(0, end, WATER - 0.046, WATER)}" fill="${col(0.08, 0.17, 0.12)}" opacity=".5"/>` +
    `<circle cx="${f(ex)}" cy="${f(sea + (EYE_Y - WATER) * H / 1.07)}" r="${f(er / 1.07)}" fill="none" stroke="${col(0.62, 0.8, 1)}" stroke-width="3" opacity=".12"/>` +
    `<path d="M${f(bx - 27)} ${f(sea)}h54V${f(wall)}h-54z" fill="url(#ldWetGold)"/><path d="M${f(XL(0.215))} ${f(sea)}H${f(XL(0.82))}v80H${f(XL(0.215))}z" fill="url(#ldWetGold)" opacity=".75"/>` +
    `<path d="M${f(tb - 28)} ${f(sea)}h56V${f(wall)}h-56zM${f(ta - 28)} ${f(sea)}h56V${f(wall)}h-56z" fill="url(#ldWetStone)"/>` +
    `<path d="${pts([[sx - 60, sea], [sx + 51.6, sea], [sx + 30, wall], [sx - 34, wall]])}" fill="${col(0.09, 0.13, 0.2)}" opacity=".45"/>` +
    `<path d="M${f(leftIn - 200)} ${f(sea + 26)}H${W}" stroke="${col(0.46, 0.68, 0.95)}" stroke-width="5" opacity=".28"/>` + streaks
  let glints = ''
  for (let g = 0; g < 3; g++) {
    let dashes = ''
    for (let i = 0; i < 34; i++) {
      const v = QUAY + 0.01 + rnd() * (WATER - QUAY - 0.02)
      dashes += `M${f(rnd() * W)} ${f(Y(v))}h${f(8 + rnd() * 22)}`
    }
    const beat = onTick(2.4 + g * 0.7)
    glints += `<path d="${dashes}" stroke="${col(0.86, 0.8, 0.74)}" stroke-width="1.6" opacity=".3" style="animation:ld-glint ${beat}s steps(${Math.round(beat * 10)},end) -${f(g * 0.9)}s infinite"/>`
  }
  let rings = ''
  for (let g = 0; g < 3; g++) {
    let set = ''
    for (let i = 0; i < 12; i++) {
      const v = QUAY + 0.012 + rnd() * (WATER - QUAY - 0.03)
      const big = 5 + 9 * (WATER - v) / (WATER - QUAY)
      set += `<ellipse cx="${f(rnd() * W)}" cy="${f(Y(v))}" rx="${f(big)}" ry="${f(big * 0.36)}"/>`
    }
    rings += `<g fill="none" stroke="${col(0.8, 0.86, 1)}" stroke-width="1.2" opacity="0" style="animation:ld-ring 1.8s steps(18,end) -${f(g * 0.6)}s infinite">${set}</g>`
  }

  // A river boat, passing now and then.
  let cabin = ''
  for (let i = 0; i < 14; i++) cabin += `M${f(-58.6 + i * 9)} -27h6.3v11h-6.3z`
  const boat =
    `<g style="animation:ld-boat 130s steps(1300,end) -10s infinite"><g transform="translate(${f(W + 250 - 299)} ${f(Y(0.188))})">` +
    `<ellipse cx="2" cy="26" rx="62" ry="24" fill="url(#ldStreak)" opacity=".6"/>` +
    `<path d="M-88 0l14 -12H88V0z" fill="${col(0.08, 0.085, 0.11)}"/><path d="M-78 -8.5l4 -3.5H88v3.5z" fill="${col(0.75, 0.78, 0.82)}"/>` +
    `<path d="M-60 -30h126v18H-60z" fill="${col(0.1, 0.11, 0.14)}"/><path d="${cabin}" fill="${col(1, 0.9, 0.62)}"/><path d="M-64 -32.5h134v2.5H-64z" fill="${col(0.8, 0.82, 0.86)}"/></g></g>`

  // The near embankment: wet paving, a granite wall, two old lamps on it, and a red telephone
  // box in the light of one of them.
  let joints = ''
  for (let i = 0; i < 3; i++) joints += `M0 ${f(Y(0.066 + i * 0.011))}H${W}`
  for (let x = 20; x < W; x += 45) joints += `M${x} ${f(Y(0.058))}v-8M${x + 22} ${f(Y(0.069))}v-9`
  const lamp = (x) =>
    `<ellipse cx="${f(x)}" cy="${f(Y(0.05))}" rx="150" ry="62" fill="url(#ldPool)"/>` +
    `<circle cx="${f(x)}" cy="${f(Y(0.232))}" r="92" fill="url(#ldLamp)" opacity=".8"/>` +
    `<path d="${bar(x - 7.5, x + 7.5, QUAY, QUAY + 0.014)}${pts([[x - 4.8, wall], [x - 2.6, Y(0.135)], [x - 2.6, Y(0.216)], [x + 2.6, Y(0.216)], [x + 2.6, Y(0.135)], [x + 4.8, wall]])}${bar(x - 13, x + 13, 0.196, 0.1995)}${bar(x - 6, x + 6, 0.212, 0.219)}${bar(x - 4.2, x + 4.2, 0.2425, 0.248)}" fill="${INK}"/>` +
    `<circle cx="${f(x)}" cy="${f(Y(0.232))}" r="11.5" fill="${col(1, 0.93, 0.72)}" style="animation:ld-waver 3.1s steps(31,end) infinite alternate"/>`
  const kx = XL(BOX_X)
  const ky = (v) => Y(0.022 + v)
  let glazing = ''
  for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) glazing += bar(kx - 12.6 + (i + 0.14) * 8.4, kx - 12.6 + (i + 0.86) * 8.4, 0.022 + 0.014 + (j + 0.14) * 0.0098, 0.022 + 0.014 + (j + 0.86) * 0.0098)
  const kiosk =
    `<circle cx="${f(kx)}" cy="${f(ky(0.045))}" r="46" fill="url(#ldLamp)" opacity=".4"/>` +
    `<path d="${bar(kx - 19.5, kx + 19.5, 0.019, 0.027)}" fill="${col(0.05, 0.05, 0.06)}"/>` +
    `<path d="M${f(kx - 17.8)} ${f(ky(0.004))}V${f(ky(0.086))}Q${f(kx)} ${f(ky(0.108))} ${f(kx + 17.8)} ${f(ky(0.086))}V${f(ky(0.004))}z" fill="url(#ldRed)"/>` +
    `<path d="${glazing}" fill="${col(1, 0.92, 0.72)}"/><path d="${bar(kx - 12.6, kx + 12.6, 0.022 + 0.0765, 0.022 + 0.0835)}" fill="${col(1, 0.95, 0.82)}"/>`
  const quay =
    `<path d="M0 ${f(wall)}H${W}V${H}H0z" fill="${col(0.15, 0.14, 0.16)}"/><path d="M0 ${f(wall)}H${W}v7H0z" fill="${col(0.25, 0.24, 0.26)}"/>` +
    `<path d="M0 ${f(Y(0.058))}H${W}V${H}H0z" fill="${col(0.06, 0.055, 0.075)}"/><path d="${joints}" stroke="${col(0.09, 0.085, 0.1)}" stroke-width="1.4"/>` +
    lamp(XL(LAMP_L)) + lamp(XR(LAMP_R)) + kiosk

  // A few birds round the tower, and the rain: three depths of streaks that fall in steps.
  let birds = ''
  for (let i = 0; i < 4; i++) {
    const beat = onTick(9 + i * 1.7)
    birds += `<path d="M-8 -3.5L0 0L8 -3.5" transform="translate(${f(bx + (i % 2 ? -1 : 1) * (20 + i * 12))} ${f(Y(0.7) - i * 9)})" style="animation:ld-bird${i % 2} ${beat}s steps(${Math.round(beat * 10)},end) -${f(i * 2.3)}s infinite"/>`
  }
  let rain = ''
  for (let g = 0; g < 3; g++) {
    const tall = [300, 240, 180][g]
    const long = [46, 34, 24][g]
    const lean = [0.13, 0.1, 0.08][g]
    let lines = ''
    for (let i = 0; i < [16, 20, 24][g]; i++) {
      const x = rnd() * (W + 60)
      const y = rnd() * tall
      for (let k = -1; k * tall < H; k++) lines += `M${f(x - lean * tall * k)} ${f(y + k * tall)}l${f(-lean * long)} ${long}`
    }
    const beat = [0.5, 0.5, 0.4][g]
    rain += `<path d="${lines}" stroke="${col(0.75, 0.8, 0.9)}" stroke-width="${[1.5, 1.2, 1][g]}" opacity="${[0.3, 0.22, 0.16][g]}" fill="none" style="animation:ld-rain${g} ${beat}s steps(${Math.round(beat * 10)},end) infinite"/>`
  }

  const stop = (at, r, g, b, o) => `<stop offset="${at}" stop-color="${col(r, g, b)}"${o === undefined ? '' : ` stop-opacity="${o}"`}/>`
  const glow = (id, r, g, b, a, mid) => `<radialGradient id="${id}">${stop(0, r, g, b, a)}${stop(0.35, r, g, b, mid)}${stop(1, r, g, b, 0)}</radialGradient>`
  return svgDoc({
    defs:
      `<linearGradient id="ldSky" x1="0" y1="0" x2="0" y2="1">${stop(0, 0.045, 0.04, 0.1)}${stop(0.4, 0.13, 0.09, 0.2)}${stop(0.74, 0.31, 0.17, 0.29)}${stop(1, 0.58, 0.29, 0.18)}</linearGradient>` +
      `<linearGradient id="ldRiver" x1="0" y1="0" x2="0" y2="1">${stop(0, 0.3, 0.16, 0.13)}${stop(0.25, 0.14, 0.085, 0.12)}${stop(1, 0.03, 0.035, 0.055)}</linearGradient>` +
      `<linearGradient id="ldGold" x1="0" y1="1" x2="0" y2="0">${stop(0, 0.84, 0.6, 0.26)}${stop(1, 0.52, 0.37, 0.16)}</linearGradient>` +
      `<linearGradient id="ldStone" x1="0" y1="1" x2="0" y2="0">${stop(0, 0.89, 0.83, 0.67)}${stop(1, 0.56, 0.52, 0.43)}</linearGradient>` +
      `<linearGradient id="ldRed" x1="0" y1="0" x2="1" y2="0">${stop(0, 0.5, 0.045, 0.04)}${stop(1, 0.74, 0.07, 0.055)}</linearGradient>` +
      `<linearGradient id="ldWetGold" x1="0" y1="0" x2="0" y2="1">${stop(0, 0.56, 0.4, 0.17, 0.6)}${stop(1, 0.5, 0.36, 0.16, 0)}</linearGradient>` +
      `<linearGradient id="ldWetStone" x1="0" y1="0" x2="0" y2="1">${stop(0, 0.6, 0.57, 0.48, 0.5)}${stop(1, 0.55, 0.52, 0.45, 0)}</linearGradient>` +
      glow('ldLamp', 1, 0.84, 0.56, 0.7, 0.24) + glow('ldFace', 1, 0.8, 0.5, 0.5, 0.2) + glow('ldPoint', 0.6, 0.8, 1, 0.5, 0.16) + glow('ldEye', 0.18, 0.3, 0.75, 0.16, 0.1) +
      glow('ldStreak', 1, 0.86, 0.6, 0.55, 0.22) + glow('ldPool', 1, 0.8, 0.45, 0.3, 0.12) +
      `<linearGradient id="ldCalm"><stop offset=".14" stop-color="#05040a" stop-opacity=".5"/><stop offset=".2" stop-color="#05040a" stop-opacity="0"/><stop offset=".26" stop-color="#05040a" stop-opacity="0"/><stop offset=".41" stop-color="#05040a" stop-opacity=".74"/><stop offset=".8" stop-color="#05040a" stop-opacity=".74"/><stop offset=".875" stop-color="#05040a" stop-opacity="0"/></linearGradient>`,
    css:
      '@keyframes ld-waver{0%{opacity:1}100%{opacity:.8}}' +
      '@keyframes ld-turn{0%{transform:rotate(0deg)}100%{transform:rotate(11.25deg)}}' +
      '@keyframes ld-hour{0%{transform:rotate(0deg)}100%{transform:rotate(720deg)}}' +
      '@keyframes ld-minute{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}' +
      '@keyframes ld-toll{0%{opacity:0}26%{opacity:0}26.5%{opacity:.9}30%{opacity:0}100%{opacity:0}}' +
      '@keyframes ld-bus{0%{transform:translateX(-387px)}100%{transform:translateX(363px)}}' +
      '@keyframes ld-cab{0%{transform:translateX(139px)}100%{transform:translateX(-701px)}}' +
      '@keyframes ld-boat{0%{transform:translateX(299px)}54%{transform:translateX(-1801px)}100%{transform:translateX(-1801px)}}' +
      '@keyframes ld-glint{0%{opacity:.3}50%{opacity:.05}100%{opacity:.3}}' +
      '@keyframes ld-ring{0%{opacity:0}11%{opacity:.5}66%{opacity:0}100%{opacity:0}}' +
      '@keyframes ld-bird0{0%{transform:translate(0,0)}25%{transform:translate(90px,-56px)}50%{transform:translate(170px,8px)}75%{transform:translate(70px,44px)}100%{transform:translate(0,0)}}' +
      '@keyframes ld-bird1{0%{transform:translate(0,0)}25%{transform:translate(-80px,-48px)}50%{transform:translate(-150px,14px)}75%{transform:translate(-60px,40px)}100%{transform:translate(0,0)}}' +
      '@keyframes ld-rain0{0%{transform:translate(0,0)}100%{transform:translate(-39px,300px)}}' +
      '@keyframes ld-rain1{0%{transform:translate(0,0)}100%{transform:translate(-24px,240px)}}' +
      '@keyframes ld-rain2{0%{transform:translate(0,0)}100%{transform:translate(-14.4px,180px)}}',
    body:
      `<rect width="${W}" height="${f(sea)}" fill="url(#ldSky)"/>${clouds}` +
      `<rect y="${f(sea)}" width="${W}" height="${f(H - sea)}" fill="url(#ldRiver)"/>` +
      `<path d="${roofs}" fill="${col(0.075, 0.065, 0.09)}"/><path d="${panes}" fill="${WARM}" opacity=".8"/>` +
      `<path d="M0 ${f(Y(BANK))}H${W}V${f(sea)}H0z" fill="${col(0.2, 0.19, 0.2)}"/>` +
      eye + bridge + bus + bridgeLamps + palace + ben + towers + shard + chains + road + cab + tower(tb) + tower(ta) + walkways +
      mirror + glints + rings + boat + quay +
      `<g stroke="${col(0.86, 0.82, 0.74)}" stroke-width="2" fill="none" stroke-linecap="round">${birds}</g>` + rain +
      `<rect width="${W}" height="${H}" fill="url(#ldCalm)"/>`,
  })
}
