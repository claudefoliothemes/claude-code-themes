// Roman Mosaic Live's picture for wherever its shader (tools/shaders/roman-mosaic-live.ts) does not
// play: the same floor, tile for tile. Every run of tiles of one color is a short line, mortar is
// drawn between the tiles, some tiles are a shade darker or paler than the rest, and lines of light
// from the water come and go in steps. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'
import { SHAPES } from './_roman-mosaic-shapes.mjs'

// A tile: ninety-six rows fill the height. The chat's middle is 928 across.
const TILE = (H / 96).toFixed(4)
const GRID = `patternUnits="userSpaceOnUse" patternTransform="translate(928 ${H}) scale(${TILE})"`

export default function scene() {
  const rnd = rng(0x70e5)
  const [[ground], ...rest] = SHAPES
  // Tiles here and there that are darker or paler: a patch that repeats, too big to notice.
  const some = (wide, tall, share) => {
    let d = ''
    for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) if (rnd() < share) d += `M${x} ${y}h1v1h-1z`
    return d
  }
  // Light through the water: long wavy lines that brighten and fade.
  let light = ''
  for (let i = 0; i < 9; i++) {
    const y = 60 + i * 105 + rnd() * 50
    const rise = 30 + rnd() * 60
    const secs = onTick(5 + rnd() * 6)
    light += `<path d="M-60 ${f(y)}q210 ${f(-rise)} 420 0t420 0t420 0t420 0" transform="rotate(${f(-9 + rnd() * 18)} 800 ${f(y)})" style="animation:rm-w ${secs}s steps(${Math.round(secs * 2)},end) -${onTick(rnd() * secs)}s infinite"/>`
  }
  return svgDoc({
    defs:
      `<pattern id="rmDark" width="13" height="11" ${GRID}><path d="${some(13, 11, 0.24)}" fill="#160f08" fill-opacity=".17"/></pattern>` +
      `<pattern id="rmPale" width="17" height="7" ${GRID}><path d="${some(17, 7, 0.22)}" fill="#fff4dc" fill-opacity=".13"/></pattern>` +
      `<pattern id="rmTile" width="1" height="1" ${GRID}><path d="M0 0H1M0 0V1M0 1H1M1 0V1" stroke="#574c3d" stroke-width=".17" fill="none"/><path d="M.15 .88V.15H.88" stroke="#fff" stroke-opacity=".16" stroke-width=".07" fill="none"/><path d="M.15 .88H.88V.15" stroke="#000" stroke-opacity=".2" stroke-width=".07" fill="none"/></pattern>` +
      '<linearGradient id="rmCalm"><stop offset=".14" stop-color="#0a0806" stop-opacity=".45"/><stop offset=".2" stop-color="#0a0806" stop-opacity="0"/><stop offset=".26" stop-color="#0a0806" stop-opacity="0"/><stop offset=".41" stop-color="#0a0806" stop-opacity=".74"/><stop offset=".76" stop-color="#0a0806" stop-opacity=".74"/><stop offset=".9" stop-color="#0a0806" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="rmEdge" r=".75"><stop offset=".4" stop-color="#0a0806" stop-opacity="0"/><stop offset="1" stop-color="#0a0806" stop-opacity=".5"/></radialGradient>',
    css: '@keyframes rm-w{0%,100%{opacity:0}50%{opacity:1}}',
    body:
      `<rect width="${W}" height="${H}" fill="#${ground}"/>` +
      `<g transform="translate(928 ${f(H - TILE / 2)}) scale(${TILE} -${TILE})" fill="none" stroke-width="1.03">${rest.map(([c, d]) => `<path d="${d}" stroke="#${c}"/>`).join('')}</g>` +
      `<rect width="${W}" height="${H}" fill="url(#rmDark)"/><rect width="${W}" height="${H}" fill="url(#rmPale)"/><rect width="${W}" height="${H}" fill="url(#rmTile)"/>` +
      `<g fill="none" stroke="#fff1cf" stroke-width="5" stroke-opacity=".17" stroke-linecap="round">${light}</g>` +
      `<rect width="${W}" height="${H}" fill="url(#rmEdge)"/><rect width="${W}" height="${H}" fill="url(#rmCalm)"/>`,
  })
}
