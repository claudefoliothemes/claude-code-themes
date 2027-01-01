// Paper Hearts Live's picture for wherever its shader (tools/shaders/paper-hearts-live.ts) does
// not play: the same handmade card, drawn from the same measures. Six garlands of folded paper
// hearts hang on threads beside the chat, each heart with its darker half and a flat shadow on
// the page; a low pile of hearts lies along the foot with the open envelope, the sealed letter
// with its wax-style heart, and three cut-paper flowers; a few loose hearts are on their way
// down, and a paper plane crosses. The garlands sway, the loose hearts fall and rock, the plane
// glides over now and then, and once in a while a small burst of hearts pops, all in steps on
// the shared 0.1 s tick. Over the chat and the list of sessions a pale veil keeps dark text easy
// to read.
import { H, W, f, onTick, svgDoc } from './_lib.mjs'

// As in the shader: placed from the middle of the chat across, in window heights, y up.
const WIDE = W / H
const MIDDLE = 0.58
const X = (x) => MIDDLE * W + x * H
const Y = (y) => H - y * H
const PAGE = '#fbf4f3'
const PALE = '#fdf9f8'
// The papers: rose, blush, coral, deep red, pale pink, dusty rose, a deeper blush, light coral.
const PAPERS = ['#ec748b', '#fbc9cd', '#f98f7a', '#c92a39', '#fce0e0', '#e08f9e', '#f9b8be', '#fbb09c']
const TIED = 1.03
const GAP = 0.118
const PILE = 0.054
// The garlands as they hang this many seconds in.
const AT = 15

const fract = (v) => v - Math.floor(v)
const hash = (x, y) => { const a = fract(x * 0.1031), b = fract(y * 0.1031), d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33); return fract((a + b + 2 * d) * (a + d)) }
const deg = (radians) => f((radians * 180) / Math.PI)

// One heart, a unit tall, and the half of it that lies in its own shade past the fold.
const HEART = 'M0 .55L.5 .05A.3536 .3536 0 0 0 0-.45A.3536 .3536 0 0 0-.5 .05Z'
const HALF = 'M0 .55L.5 .05A.3536 .3536 0 0 0 0-.45Z'
// A heart at a place in the picture: its flat shadow, and the folded paper itself. `turn` is as
// in the shader, in radians, and `wide` is below zero when the fold faces the other way.
const shadow = (x, y, big, turn, wide = 1) => `<use href="#phS" transform="translate(${f(x + big * 0.09)} ${f(y + big * 0.12)})rotate(${deg(-turn)})scale(${f(big * Math.abs(wide))} ${f(big)})"/>`
const heart = (x, y, big, turn, paper, wide = 1) => `<use href="#phH" fill="${PAPERS[paper]}" transform="translate(${f(x)} ${f(y)})rotate(${deg(-turn)})scale(${f(big * wide)} ${f(big)})"/>`

// The threads, as the shader hangs them in a window this wide.
const SPREAD = Math.min(0.1, Math.max(0.078, 0.055 * WIDE))
const threadX = (k) => (k < 3 ? (0.2475 - MIDDLE) * WIDE + (k - 1) * SPREAD : Math.min(0.915 * WIDE, WIDE - SPREAD - 0.06) - MIDDLE * WIDE + (k - 4) * SPREAD)
const HEARTS = [6, 5, 4, 5, 4, 6]
const FIRST = [0.125, 0.16, 0.11, 0.15, 0.12, 0.17]
const garland = (k) => {
  const x = X(threadX(k))
  const top = Y(TIED)
  let shadows = ''
  let hearts = ''
  for (let n = 0; n < HEARTS[k]; n++) {
    const id = k * 7 + n
    const own = hash(id * 1.31 + 3.7, k * 1.3 + 9.1)
    const flip = Math.cos(AT * (0.25 + 0.2 * fract(own * 113.77)) + id * 2.4)
    const wide = (0.42 + 0.58 * flip * flip) * (flip < 0 ? -1 : 1)
    const big = (0.066 + 0.022 * own) * H
    const turn = 0.24 * (fract(own * 57.31) - 0.5)
    const y = top + (FIRST[k] + n * GAP) * H
    shadows += shadow(x, y, big, turn, wide)
    hearts += heart(x, y, big, turn, Math.floor(hash(id * 2.77 + 1.1, id * 0.61 + 7.3) * 7.999), wide)
  }
  const foot = top + (FIRST[k] + (HEARTS[k] - 1) * GAP) * H
  const sway = onTick(5.2 + 0.37 * ((k * 3) % 5))
  return (
    `<g style="transform-origin:${f(x)}px ${f(top)}px;animation:ph-sway ${sway}s steps(${Math.round(sway * 10)},end) -${onTick(1.3 * k)}s infinite alternate">` +
    `<path d="M${f(x)} ${f(top)}V${f(foot)}" stroke="#cda9ac" stroke-width="2.2" fill="none"/>` +
    `<g fill="#7d4454" fill-opacity=".15">${shadows}</g>${hearts}</g>`
  )
}

// One row of the pile: a heart to a square, turned any way up, thick beside the chat and thin
// behind it.
const lying = (row, rowY, shift, thin) => {
  let shadows = ''
  let hearts = ''
  for (let c = Math.floor((-MIDDLE * WIDE) / PILE + shift) - 1; c <= Math.ceil(((1 - MIDDLE) * WIDE) / PILE + shift) + 1; c++) {
    const own = hash(c * 1.37 + row * 19.1 + 2.3, row * 7.7 + c * 0.11 + 5.9)
    const own2 = fract(own * 57.31)
    const own3 = fract(own * 113.77)
    const hx = (c + 0.5 + 0.7 * (own - 0.5) - shift) * PILE
    const u = MIDDLE + hx / WIDE
    if (own3 <= thin + (u < 0.37 || u > 0.79 ? 0 : 0.5)) continue
    const big = (0.033 + 0.018 * own2) * H
    const turn = (fract(own * 331.3) - 0.5) * 3.2
    const x = X(hx)
    const y = Y(rowY + 0.03 * (own2 - 0.5))
    shadows += shadow(x, y, big, turn)
    hearts += heart(x, y, big, turn, Math.floor(fract(own * 719.3) * 7.999), own3 > 0.5 ? 1 : -1)
  }
  return `<g fill="#7d4454" fill-opacity=".13">${shadows}</g>${hearts}`
}

// A cut-paper flower: six round petals, a smaller ring of six laid on top half a petal round,
// and a button in the middle.
const flower = (u, y, big, turn, outer, inner) =>
  `<g transform="translate(${f(X((u - MIDDLE) * WIDE))} ${f(Y(y))})rotate(${deg(-turn)})scale(${big})">` +
  `<use href="#phF" fill="#7d4454" fill-opacity=".16" transform="translate(.2 .27)"/><use href="#phF" fill="${PAPERS[outer]}"/>` +
  `<use href="#phF" fill="${PAPERS[inner]}" transform="rotate(30)scale(.62)"/><circle r=".2" fill="#fdeccb"/></g>`

// A loose heart on its way down: it falls the height of the window and rocks as it comes.
const falling = (n, u, y, big, paper, seconds, wait) => {
  const x = f(u * W)
  const fall = onTick(seconds)
  const rock = onTick(3.9 + 0.7 * n)
  return (
    `<g style="animation:ph-fall${n} ${fall}s steps(${Math.round(fall * 10)},end) -${onTick(wait)}s infinite">` +
    `<g style="transform-origin:${x}px ${y}px;animation:ph-rock ${rock}s steps(${Math.round(rock * 10)},end) -${onTick(0.8 * n)}s infinite alternate">` +
    `<g fill="#7d4454" fill-opacity=".13">${shadow(+x, y, big, 0, 0.8)}</g>${heart(+x, y, big, 0, paper, n % 2 ? -0.8 : 0.8)}</g></g>`
  )
}
const FALLING = [[0.187, 310, 40, 6, 19], [0.262, 660, 34, 0, 23], [0.318, 180, 43, 2, 17], [0.846, 540, 37, 5, 21], [0.93, 250, 42, 1, 18], [0.984, 730, 33, 7, 24]]

// A burst: eight hearts thrown out from one spot, then sinking and gone. It plays over 28 ticks
// of a 100 second round and waits out the rest.
const POP_FRAMES = Array.from({ length: 28 }, (_, k) => {
  const age = k / 10
  const out = (1 - Math.exp(-3.2 * age)) / (1 - Math.exp(-3.2 * 2.7))
  const sunk = 110 * (age - (1 - Math.exp(-1.6 * age)) / 1.6)
  return `${f(k / 10)}%{transform:translateY(${f(sunk)}px) scale(${f(0.12 + 0.88 * out)});opacity:${f(age < 1.7 ? 1 : Math.max(0, (2.7 - age) / 1))}}`
}).join('')
const burst = (u, y, wait) => {
  const x = f(X((u - MIDDLE) * WIDE))
  const top = f(Y(y))
  let hearts = ''
  for (let n = 0; n < 8; n++) {
    const own = hash(n * 5.3 + 1.7 + u * 31, n * 2.9 + 0.37)
    const way = (6.2832 * (n + 0.7 * own)) / 8
    const far = 115 + 80 * fract(own * 57.31)
    hearts += heart(+x + Math.cos(way) * far, +top - Math.sin(way) * far * 0.8, 38 + 18 * fract(own * 57.31), way * 0.5, [0, 2, 3, 7, 5][Math.floor(fract(own * 719.3) * 4.999)], n % 2 ? -0.75 : 0.9)
  }
  return `<g opacity="0" style="transform-origin:${x}px ${top}px;animation:ph-pop 100s steps(1,end) -${wait}s infinite">${hearts}</g>`
}

export default function scene() {
  return svgDoc({
    defs:
      `<path id="phS" d="${HEART}"/>` +
      `<g id="phH"><path d="${HEART}"/><path d="${HALF}" fill="#5a1024" fill-opacity=".15"/></g>` +
      `<g id="phF"><circle r=".64"/>${[0, 60, 120, 180, 240, 300].map((a) => `<circle cx="${f(0.68 * Math.cos((a * Math.PI) / 180))}" cy="${f(0.68 * Math.sin((a * Math.PI) / 180))}" r=".33"/>`).join('')}</g>` +
      `<radialGradient id="phWax" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="#ef5a63"/><stop offset=".45" stop-color="#c81d2c"/><stop offset="1" stop-color="#8f1421"/></radialGradient>` +
      `<filter id="phSoft" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>` +
      `<linearGradient id="phCalm"><stop offset="0" stop-color="${PALE}" stop-opacity=".6"/><stop offset=".15" stop-color="${PALE}" stop-opacity=".6"/><stop offset=".185" stop-color="${PALE}" stop-opacity=".3"/><stop offset=".22" stop-color="${PALE}" stop-opacity="0"/>` +
      `<stop offset=".27" stop-color="${PALE}" stop-opacity="0"/><stop offset=".34" stop-color="${PALE}" stop-opacity=".4"/><stop offset=".41" stop-color="${PALE}" stop-opacity=".8"/><stop offset=".77" stop-color="${PALE}" stop-opacity=".8"/>` +
      `<stop offset=".835" stop-color="${PALE}" stop-opacity=".4"/><stop offset=".9" stop-color="${PALE}" stop-opacity="0"/></linearGradient>`,
    css:
      '@keyframes ph-sway{from{transform:rotate(-1.9deg)}to{transform:rotate(1.9deg)}}' +
      '@keyframes ph-rock{from{transform:translateX(-16px) rotate(-24deg)}to{transform:translateX(16px) rotate(24deg)}}' +
      FALLING.map(([, y], n) => `@keyframes ph-fall${n}{from{transform:translateY(${-y - 70}px)}to{transform:translateY(${H + 70 - y}px)}}`).join('') +
      '@keyframes ph-fly{from{transform:translateX(-640px)}to{transform:translateX(5820px)}}' +
      '@keyframes ph-wave{from{transform:translateY(-34px) rotate(-5deg)}to{transform:translateY(34px) rotate(6deg)}}' +
      `@keyframes ph-pop{${POP_FRAMES}2.8%{transform:scale(1);opacity:0}100%{transform:scale(1);opacity:0}}`,
    body:
      `<rect width="${W}" height="${H}" fill="${PAGE}"/>` +
      // The loose hearts come down behind the pile, so they go into it at the foot.
      FALLING.map(([u, y, big, paper, seconds], n) => falling(n, u, y, big, paper, seconds, 3.7 * n + 2)).join('') +
      lying(2, 0.108, 0.71, 0.5) +
      lying(1, 0.07, 0.37, 0.2) +
      // The open envelope, left of the chat: the flap stands up behind, the inside shows in its
      // mouth, three hearts are on their way out, and the pocket's front lies over their feet.
      `<g transform="translate(${f(X((0.239 - MIDDLE) * WIDE))} ${f(Y(0.112))})rotate(9.17)">` +
      `<rect x="-88" y="-52" width="192" height="128" fill="#7d4454" fill-opacity=".3" filter="url(#phSoft)"/>` +
      `<path d="M-92-60L0-138L92-60Z" fill="#f5e0df"/><path d="M-92-60L0-138L92-60" fill="none" stroke="#e6c3c5" stroke-width="2"/>` +
      `<rect x="-92" y="-60" width="184" height="120" fill="#d7a5a9"/>` +
      `<g fill="#7d4454" fill-opacity=".2">${shadow(-36, -46, 36, -0.38)}${shadow(46, -40, 31, 0.55)}${shadow(8, -62, 41, 0.12)}</g>` +
      heart(-36, -46, 36, -0.38, 3) + heart(46, -40, 31, 0.55, 7, -1) + heart(8, -62, 41, 0.12, 0, -1) +
      `<path d="M-92-60L0-3L92-60V60H-92Z" fill="#f8cdd0"/><path d="M-92 60L0-3L92 60" fill="none" stroke="#e5b3b8" stroke-width="2.4"/>` +
      `<path d="M-92-60L0-3L92-60" fill="none" stroke="#fde4e5" stroke-width="3"/></g>` +
      // The sealed letter, right of the chat: cream paper, its flap folded down to a point, and
      // a heart of red wax on the point.
      `<g transform="translate(${f(X((1 - MIDDLE) * WIDE - Math.max(0.0775 * WIDE, 0.108)))} ${f(Y(0.1))})rotate(-7.45)">` +
      `<rect x="-82" y="-49" width="180" height="122" fill="#7d4454" fill-opacity=".3" filter="url(#phSoft)"/>` +
      `<rect x="-86" y="-57" width="172" height="114" fill="#fbf4ec"/><path d="M-86 57L0 5.7L86 57" fill="none" stroke="#e9ddd2" stroke-width="2"/>` +
      `<path d="M-86-57L0 11L86-57" fill="none" stroke="#b9a596" stroke-width="7" stroke-opacity=".22"/><path d="M-86-57L0 5.7L86-57Z" fill="#fffaf3"/>` +
      `<path d="M-86-57L0 5.7L86-57" fill="none" stroke="#dccfc3" stroke-width="1.6"/>` +
      `<use href="#phS" fill="#5a1024" fill-opacity=".3" transform="translate(3 13)scale(33)"/><use href="#phS" fill="url(#phWax)" transform="translate(0 8.7)scale(30)"/>` +
      `<ellipse cx="-6" cy="2" rx="5.5" ry="3.6" fill="#fff" fill-opacity=".55" transform="rotate(-28 -6 2)"/></g>` +
      lying(0, 0.036, 0, 0) +
      lying(3, 0.006, 0.53, 0.12) +
      flower(0.31, 0.062, 36, 0.3, 1, 2) + flower(0.849, 0.056, 31, 1.1, 7, 0) + flower(0.1725, 0.152, 27, 0.7, 4, 5) +
      [0, 1, 2, 3, 4, 5].map(garland).join('') +
      burst(0.287, 0.41, 79) + burst(0.9, 0.44, 29) +
      // The paper plane: a pale wing above the fold and the darker side of the body below it.
      `<g style="animation:ph-fly 38s steps(380,end) -25.5s infinite"><g style="transform-origin:430px 245px;animation:ph-wave 3.3s steps(33,end) infinite alternate">` +
      `<path d="M510 295L410 267.5L437.5 295L426 314Z" fill="#7d4454" fill-opacity=".1"/>` +
      `<path d="M480 245H407.5L396 264Z" fill="#ead6d7"/><path d="M480 245L380 217.5L407.5 245Z" fill="#fefaf6"/><path d="M480 245H407.5" stroke="#d9c3c4" stroke-width="1.2"/></g></g>` +
      `<rect width="${W}" height="${H}" fill="url(#phCalm)"/>`,
  })
}
