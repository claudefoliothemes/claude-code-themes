// Wood Inlay Live's picture for wherever its shader (tools/shaders/wood-inlay-live.ts) does not play: one frame of
// it traced into flat shapes, with a slow gleam on the sun and glints down the river, in steps. Every change lands on the
// shared 0.1 s tick.
import { f, onTick, rng } from './_lib.mjs'
import { traced } from './_traced.mjs'
import { SHAPES } from './_wood-inlay-shapes.mjs'

// The bears, drawn as the shader lays them: each piece an oval or a rounded block, in body lengths.
const bear = (cx, cy, s, body, light, far, nose) => {
  const oval = (x, y, w, h, c) => `<ellipse cx="${f(cx + x * s)}" cy="${f(cy - y * s)}" rx="${f(w * s)}" ry="${f(h * s)}" fill="${c}"/>`
  const leg = (x, y, w, h, c) => `<rect x="${f(cx + (x - w) * s)}" y="${f(cy - (y + h) * s)}" width="${f(w * 2 * s)}" height="${f(h * 2 * s)}" rx="${f(0.055 * s)}" fill="${c}"/>`
  return `<g stroke="#1a0d07" stroke-width="2">${leg(-0.09, -0.27, 0.068, 0.2, far)}${leg(0.17, -0.27, 0.075, 0.2, far)}${oval(-0.45, 0.29, 0.052, 0.055, far)}${oval(0.02, 0.045, 0.4, 0.225, body)}${oval(0.29, 0.015, 0.25, 0.265, light)}${leg(0.36, -0.275, 0.088, 0.205, body)}${oval(-0.23, 0.075, 0.215, 0.255, light)}${leg(-0.265, -0.275, 0.08, 0.205, body)}${oval(-0.555, 0.262, 0.05, 0.055, light)}${oval(-0.5, 0.145, 0.158, 0.138, light)}${oval(-0.638, 0.098, 0.09, 0.066, nose)}</g>${oval(-0.708, 0.118, 0.027, 0.023, '#0c0706')}${oval(-0.545, 0.182, 0.0155, 0.0165, '#0c0706')}`
}

export default function scene() {
  const rnd = rng(0x3ea2)
  let glints = ''
  for (let i = 0; i < 18; i++) { const t = rnd(), y = 640 + t * 340, x = 905 + t * t * 130 + (rnd() - 0.5) * (30 + t * 220); glints += `<path d="M${f(x)} ${f(y)}l${f(4 + t * 14)} ${f(10 + t * 18)}" style="animation:wi-g ${onTick(1.6 + rnd() * 2.6)}s steps(5,end) -${onTick(rnd() * 3)}s infinite"/>` }
  return traced({
    shapes: SHAPES, calm: 0.52, dark: '#090503',
    defs: '<radialGradient id="wiG"><stop offset="0" stop-color="#ffdf9c" stop-opacity=".3"/><stop offset="1" stop-color="#ffb45c" stop-opacity="0"/></radialGradient>',
    css: '@keyframes wi-g{0%,100%{opacity:.75}50%{opacity:0}}@keyframes wi-s{0%,100%{opacity:1}50%{opacity:.35}}',
    over: `<circle cx="398" cy="215" r="90" fill="none" stroke="#1a0d07" stroke-width="24"/><circle cx="398" cy="215" r="90" fill="none" stroke="#b8481c" stroke-width="19"/>${bear(1460, 682, 218, '#6b4026', '#80502f', '#472a19', '#c08a5a')}${bear(1356, 814, 112, '#80502f', '#99633c', '#573420', '#cf9a68')}<circle cx="398" cy="215" r="330" fill="url(#wiG)" style="animation:wi-s 12s steps(40,end) infinite"/><g stroke="#f4ead2" stroke-width="3" stroke-linecap="round">${glints}</g>`,
  })
}
