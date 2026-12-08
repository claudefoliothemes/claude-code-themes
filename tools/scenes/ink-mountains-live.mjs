// A Chinese ink landscape on warm rice paper: three ranges of peaks fading into mist, tall stone
// pillars at either side, a pine, a small pavilion with red posts, a pale red sun, cranes, a boat
// on the water, and a red seal. This picture is the theme on its own wherever shaders do not
// play; where they do, tools/shaders/ink-mountains-live.ts paints the same scroll live, with mist
// that drifts and parts round the pointer.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, svgDoc } from './_lib.mjs'

export default function scene() {
  const INK = '#1a1b20'
  // One helper writes every attribute once: a tag that repeats an attribute is not valid SVG.
  const brush = (width, opacity = 0.9) => `fill="none" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${opacity}"`
  const ridge = (base, tall, a, b) => { let d = `M0 ${H}V${f(base)}`; for (let x = 0; x <= W; x += 20) d += `L${x} ${f(base - tall * Math.abs(Math.sin(x * a + b)) - tall * 0.35 * Math.sin(x * a * 2.6 + b))}`; return d + `V${H}z` }
  const pillar = (cx, top, half) => { let left = '', right = ''; for (let y = top; y <= 880; y += 24) { const w = half * (1 + 0.4 * (y - top) / (880 - top)) + 7 * Math.sin(y * 0.07 + cx); left += `L${f(cx - w)} ${y}`; right = `L${f(cx + w + 5 * Math.sin(y * 0.11))} ${y}` + right } return `M${cx} ${top - 14}${left}${right}z` }

  return svgDoc({
    defs:
      `<radialGradient id="i-sheet" r=".8"><stop offset="0" stop-color="#f5efdc"/><stop offset="1" stop-color="#e4dcc4"/></radialGradient>` +
      `<linearGradient id="i-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}" stop-opacity=".26"/><stop offset=".5" stop-color="${INK}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="i-mid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}" stop-opacity=".42"/><stop offset=".45" stop-color="${INK}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="i-near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}" stop-opacity=".56"/><stop offset=".4" stop-color="${INK}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="i-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}" stop-opacity=".88"/><stop offset=".6" stop-color="${INK}" stop-opacity=".55"/><stop offset="1" stop-color="${INK}" stop-opacity="0"/></linearGradient>`,
    css: `@keyframes i-drift{0%{transform:translate(0,0)}100%{transform:translate(90px,0)}}@keyframes i-fly{0%{transform:translate(0,0)}100%{transform:translate(160px,-14px)}}@keyframes i-bob{0%{transform:translate(0,0)}100%{transform:translate(60px,-3px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#i-sheet)"/>` +
      `<circle cx="1120" cy="200" r="60" fill="#cc3a26" fill-opacity=".55"/>` +
      `<path d="${ridge(400, 100, 0.0035, 1)}" fill="url(#i-far)"/><path d="${ridge(530, 130, 0.005, 2.3)}" fill="url(#i-mid)"/><path d="${ridge(730, 90, 0.004, 0.5)}" fill="url(#i-near)"/>` +
      `<g style="animation:i-drift 30s steps(300,end) infinite alternate"><ellipse cx="700" cy="640" rx="620" ry="46" fill="#f5efdc" fill-opacity=".7"/><ellipse cx="1150" cy="520" rx="420" ry="34" fill="#f5efdc" fill-opacity=".55"/></g>` +
      `<path d="${pillar(488, 420, 50)}" fill="url(#i-rock)"/><path d="${pillar(376, 230, 70)}" fill="url(#i-rock)"/><path d="${pillar(1312, 500, 50)}" fill="url(#i-rock)"/><path d="${pillar(1440, 160, 85)}" fill="url(#i-rock)"/>` +
      `<path d="M1414 320q6 190 -4 420" fill="none" stroke="#f5efdc" stroke-width="14" stroke-opacity=".8"/>` +
      `<path d="M396 240l30 -50l45 -20l35 -40M426 190l-25 -36M471 170l55 -6" ${brush(9)}/>` +
      `<g fill="${INK}" fill-opacity=".82"><ellipse cx="501" cy="114" rx="54" ry="15"/><ellipse cx="406" cy="144" rx="42" ry="13"/><ellipse cx="536" cy="156" rx="38" ry="12"/><ellipse cx="451" cy="92" rx="36" ry="11"/></g>` +
      `<path d="M442 380q46 -30 92 0M488 354l-30 20M488 354l30 20M488 354v-10M454 416h68" ${brush(6)}/><path d="M466 414v-36M510 414v-36" fill="none" stroke="#cc3a26" stroke-width="6"/>` +
      `<g style="animation:i-fly 16s steps(160,end) infinite alternate"><path d="M300 160l34 4M310 162l-18 -16M310 162l18 -14M250 142l34 4M260 144l-18 -16M260 144l18 -14M215 174l34 4M225 176l-18 -16M225 176l18 -14" ${brush(4)}/></g>` +
      `<path d="M0 870H${W}M120 905h300M700 925h420M1180 895h260" ${brush(2, 0.25)}/>` +
      `<g style="animation:i-bob 12s steps(120,end) infinite alternate"><path d="M900 912q56 22 112 0M930 898q20 -22 40 0M986 910v-28M974 872l12 -8l12 8M994 866l22 62" ${brush(5)}/></g>` +
      `<rect x="1502" y="879" width="52" height="52" fill="#cc3a26" fill-opacity=".9"/><path d="M1512 893h32M1512 917h32M1519 899v12M1537 899v12" fill="none" stroke="#f5efdc" stroke-width="5"/>`,
  })
}
