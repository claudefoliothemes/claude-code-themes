// Deep water at night with jellyfish rising through it, each lit from inside: a clear bell with a
// bright heart, and long tentacles trailing behind. The water is full of sea sparkle, specks of
// plankton that wink on and off. This picture is the theme on its own wherever shaders do not play;
// where they do, tools/shaders/jellyfish-live.ts draws the same water live, with jellyfish that
// pulse and sparkle that lights up around the pointer. Our own artwork, vector. Every change lands
// on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

// Aqua, violet, rose, and sea green.
const HUES = ['#33e0ff', '#9e6bff', '#ff6bc2', '#4dffb8']

export default function scene() {
  const rnd = rng(907)
  let css = '@keyframes jf-wink{0%,100%{opacity:.12}50%{opacity:1}}@keyframes jf-beat{0%,100%{transform:scale(1,1)}50%{transform:scale(.88,1.1)}}'
  let defs = '', jellies = '', specks = ''

  HUES.forEach((hue, i) => {
    defs += `<radialGradient id="jf-b${i}" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="${hue}" stop-opacity=".1"/><stop offset=".7" stop-color="${hue}" stop-opacity=".3"/><stop offset="1" stop-color="${hue}" stop-opacity=".85"/></radialGradient>`
  })

  // One jellyfish, drawn around its own middle: s is half the width of its bell.
  const jelly = (s, hue) => {
    let arms = ''
    for (let k = 0; k < 4; k++) {
      const x0 = s * 0.82 * (k / 1.5 - 1), long = s * (2.4 + rnd() * 1.4), sway = s * (0.16 + rnd() * 0.1) * (k % 2 ? 1 : -1)
      arms += `M${f(x0)} ${f(s * 0.12)}c${f(sway)} ${f(long * 0.3)} ${f(-sway)} ${f(long * 0.6)} ${f(-x0 * 0.3)} ${f(long)}`
    }
    return `<path d="${arms}" fill="none" stroke="${HUES[hue]}" stroke-width="${f(Math.max(1.2, s * 0.04))}" stroke-linecap="round" opacity=".5"/>` +
      `<path d="M0 ${f(s * 0.1)}q${f(s * 0.14)} ${f(s * 0.5)} 0 ${f(s)}t0 ${f(s * 0.7)}" fill="none" stroke="${HUES[hue]}" stroke-width="${f(s * 0.12)}" stroke-linecap="round" opacity=".28"/>` +
      `<g style="animation:jf-beat ${onTick(4.5 + rnd() * 2)}s steps(${Math.round(50)},end) -${onTick(rnd() * 4)}s infinite">` +
      `<path d="M${f(-s)} ${f(s * 0.14)}C${f(-s)} ${f(-s * 0.5)} ${f(-s * 0.55)} ${f(-s * 0.76)} 0 ${f(-s * 0.76)}S${f(s)} ${f(-s * 0.5)} ${f(s)} ${f(s * 0.14)}Q0 ${f(s * 0.3)} ${f(-s)} ${f(s * 0.14)}Z" fill="url(#jf-b${hue})" stroke="${HUES[hue]}" stroke-width="${f(Math.max(1, s * 0.035))}" stroke-opacity=".8"/>` +
      `<ellipse cy="${f(-s * 0.28)}" rx="${f(s * 0.44)}" ry="${f(s * 0.24)}" fill="#fff" opacity=".42"/></g>`
  }

  // Far to near: small and dim first. Each rises the height of the picture and comes round again.
  const SHOALS = [{ count: 6, big: 30, pace: 9, light: 0.4 }, { count: 4, big: 60, pace: 13, light: 0.72 }, { count: 3, big: 108, pace: 17, light: 1 }]
  SHOALS.forEach(({ count, big, pace, light }, n) => {
    for (let k = 0; k < count; k++) {
      const s = big * (0.8 + rnd() * 0.4), id = `${n}-${k}`
      const x = ((k + 0.25 + rnd() * 0.5) / count) * W, travel = H + s * 9
      const secs = onTick(travel / pace)
      css += `@keyframes jf-r${id}{from{transform:translate(${f(x)}px,${f(H + s * 2)}px)}to{transform:translate(${f(x)}px,${f(-s * 7)}px)}}`
      jellies += `<g opacity="${light}" style="animation:jf-r${id} ${secs}s steps(${Math.round(secs * 10)},end) -${onTick(rnd() * secs)}s infinite">${jelly(s, Math.floor(rnd() * HUES.length))}</g>`
    }
  })

  // Sea sparkle: most specks hold still and dim, some wink.
  for (let i = 0; i < 150; i++) {
    const secs = onTick(2.4 + rnd() * 5), winks = i % 3 === 0
    specks += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H)}" r="${f(1.1 + rnd() * 1.6)}" opacity="${winks ? 1 : f(0.1 + rnd() * 0.22)}"${winks ? ` style="animation:jf-wink ${secs}s steps(${Math.round(secs * 5)},end) -${onTick(rnd() * secs)}s infinite"` : ''}/>`
  }

  return svgDoc({
    defs: defs +
      `<linearGradient id="jf-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#062a4c"/><stop offset=".55" stop-color="#03142b"/><stop offset="1" stop-color="#010812"/></linearGradient>` +
      `<linearGradient id="jf-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fb6e0" stop-opacity=".16"/><stop offset="1" stop-color="#3fb6e0" stop-opacity="0"/></linearGradient>`,
    css,
    body:
      `<rect width="${W}" height="${H}" fill="url(#jf-sea)"/>` +
      `<path d="M260 0L520 0L300 ${H * 0.8}L120 ${H * 0.8}Z" fill="url(#jf-beam)"/><path d="M940 0L1130 0L1010 ${H * 0.7}L880 ${H * 0.7}Z" fill="url(#jf-beam)"/>` +
      `<g fill="#7fe6ff">${specks}</g>${jellies}`,
  })
}
