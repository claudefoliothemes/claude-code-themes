// A still picture made of flat shapes traced from a shader's own frame: [[color, path], ...], the
// first color the ground. The shapes lie on a 520 by 325 grid. `calm` is how much the picture is
// dimmed behind the chat, `dark` the color it is dimmed with, and `over` whatever moves on top.
import { H, W, svgDoc } from './_lib.mjs'

export const traced = ({ shapes, calm = 0.55, dark = '#060608', defs = '', css = '', over = '' }) => {
  const [[ground], ...rest] = shapes
  return svgDoc({
    defs: `<linearGradient id="trCalm"><stop offset=".26" stop-color="${dark}" stop-opacity="0"/><stop offset=".41" stop-color="${dark}" stop-opacity="${calm}"/><stop offset=".76" stop-color="${dark}" stop-opacity="${calm}"/><stop offset=".9" stop-color="${dark}" stop-opacity="0"/></linearGradient><radialGradient id="trEdge" r=".75"><stop offset=".45" stop-color="${dark}" stop-opacity="0"/><stop offset="1" stop-color="${dark}" stop-opacity=".45"/></radialGradient>${defs}`,
    css,
    body: `<rect width="${W}" height="${H}" fill="#${ground}"/><g transform="scale(3.0769)" stroke-width=".7" stroke-linejoin="round">${rest.map(([c, d]) => `<path d="${d}" fill="#${c}" stroke="#${c}"/>`).join('')}</g>${over}<rect width="${W}" height="${H}" fill="url(#trEdge)"/><rect width="${W}" height="${H}" fill="url(#trCalm)"/>`,
  })
}
