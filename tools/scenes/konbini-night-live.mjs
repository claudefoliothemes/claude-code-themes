// Konbini Night Live's picture for wherever its shader (tools/shaders/konbini-night-live.ts) does
// not play: the same street from the same measures, as flat shapes. The shop with its lit sign,
// shelves, fridge, counter, and doors; the bicycle, the umbrella stand, and the cat; the three
// vending machines under the lamp; the pole and its wires; the flats with their neon. The road
// shows the lit things upside down. Rain falls, the neon buzzes, the lamp's moths circle, and the
// cat blinks, all in steps on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

// As in the shader: where things stand, where the kerb is, and how wide the shop is.
const GROUND = 0.3
const ROAD = 0.24
const SHOP = 0.62
const WIDE = W / H
// Across the whole window, from the sidebar's edge, and along the shop: all in window heights.
const XA = (x) => x * H
const XL = (x) => 0.165 * W + x * H
const SX = (x) => W - (SHOP - x) * H
const Y = (v) => H - v * H
// A color as the shader shows it: its light rolled off the same way.
const col = (r, g, b) => '#' + [r, g, b].map((c) => Math.round(255 * (1 - Math.exp(-c * 1.9))).toString(16).padStart(2, '0')).join('')

export default function scene() {
  const rnd = rng(0x24c0)
  // A box given in the shader's own measures: `at` turns its x into points.
  const box = (at, x0, x1, v0, v1, fill, more = '') => `<rect x="${f(at(x0))}" y="${f(Y(v1))}" width="${f(at(x1) - at(x0))}" height="${f((v1 - v0) * H)}" fill="${fill}"${more}/>`
  const line = (at, x0, v0, x1, v1, width, stroke) => `<path d="M${f(at(x0))} ${f(Y(v0))}L${f(at(x1))} ${f(Y(v1))}" stroke="${stroke}" stroke-width="${f(width * H)}" stroke-linecap="round"/>`
  const goods = () => col(0.25 + 0.72 * rnd(), 0.25 + 0.72 * rnd(), 0.25 + 0.72 * rnd())

  // Far blocks with a few lit windows, and the flats behind the shop.
  let far = ''
  for (let i = 0; i * 0.13 < WIDE; i++) {
    const top = 0.44 + 0.3 * rnd()
    far += box(XA, i * 0.13 + 0.005, (i + 1) * 0.13 - 0.005, GROUND, top, col(0.026, 0.032, 0.068))
    for (let k = 0; k < 5; k++) {
      const wx = i * 0.13 + 0.012 + Math.floor(rnd() * 4) * 0.0325
      const wy = 0.32 + Math.floor(rnd() * ((top - 0.36) / 0.028)) * 0.028
      far += box(XA, wx, wx + 0.016, wy, wy + 0.013, rnd() > 0.2 ? col(0.8, 0.6, 0.3) : col(0.45, 0.62, 0.85))
    }
  }
  let flats = box(SX, SHOP - 0.34, SHOP + 0.3, GROUND, 0.965, col(0.04, 0.045, 0.088)) + box(SX, SHOP - 0.125, SHOP - 0.07, 0.965, 0.993, col(0.035, 0.04, 0.078))
  for (let row = 0; row < 4; row++) {
    const v0 = 0.75 + row * 0.058
    flats += box(SX, SHOP - 0.34, SHOP + 0.3, v0, v0 + 0.0174, col(0.062, 0.07, 0.122))
    for (let k = 0; k < 6; k++) {
      if (rnd() < 0.55 || row === 0) continue
      const x1 = SHOP - k * 0.062 - 0.009
      flats += box(SX, x1 - 0.044, x1, v0 + 0.022, v0 + 0.053, rnd() > 0.2 ? col(0.92, 0.72, 0.42) : col(0.45, 0.68, 0.95))
    }
  }
  const neon =
    box(SX, SHOP - 0.254, SHOP - 0.211, 0.774, 0.956, col(0.06, 0.02, 0.07)) +
    `<g style="animation:kn-buzz ${onTick(2.3)}s steps(23,end) infinite">` +
    `<rect x="${f(SX(SHOP - 0.251))}" y="${f(Y(0.953))}" width="${f(0.037 * H)}" height="${f(0.176 * H)}" fill="none" stroke="#ff5aa0" stroke-width="3.4"/>` +
    [0, 1, 2].map((k) => { const y = 0.94 - k * 0.05, x0 = SHOP - 0.244, x1 = SHOP - 0.221; return k === 0 ? box(SX, x0 + 0.005, x1 - 0.005, y - 0.018, y - 0.012, '#ffe4f0') + box(SX, x0, x1, y - 0.038, y - 0.032, '#ffe4f0') : k === 1 ? box(SX, x0, x1, y - 0.014, y - 0.008, '#ffe4f0') + box(SX, x0, x1, y - 0.042, y - 0.036, '#ffe4f0') + box(SX, x1 - 0.006, x1, y - 0.042, y - 0.008, '#ffe4f0') : box(SX, x0, x1, y - 0.028, y - 0.022, '#ffe4f0') + box(SX, x0 + 0.0085, x0 + 0.0145, y - 0.044, y - 0.006, '#ffe4f0') }).join('') +
    '</g>'

  // The house behind the machines.
  const house =
    box(XL, -0.3, 0.3, GROUND, 0.64, col(0.056, 0.064, 0.11)) +
    Array.from({ length: 16 }, (_, i) => box(XL, -0.3, 0.3, GROUND + i * 0.021, GROUND + i * 0.021 + 0.0025, col(0.04, 0.046, 0.085))).join('') +
    box(XL, -0.3, 0.215, 0.672, 0.885, col(0.05, 0.057, 0.1)) +
    box(XL, -0.3, 0.24, 0.885, 0.915, col(0.028, 0.032, 0.062)) +
    box(XL, -0.3, 0.325, 0.64, 0.675, col(0.032, 0.037, 0.07)) +
    box(XL, 0.046, 0.129, 0.731, 0.834, col(0.03, 0.033, 0.06)) +
    box(XL, 0.05, 0.125, 0.735, 0.83, col(1, 0.8, 0.46)) +
    box(XL, 0.05, 0.078, 0.735, 0.83, col(0.9, 0.56, 0.32)) +
    box(XL, 0.086, 0.089, 0.735, 0.83, col(0.03, 0.033, 0.06)) +
    box(XL, 0.05, 0.125, 0.781, 0.784, col(0.03, 0.033, 0.06))

  // Wires from the pole.
  const px = XL(0.262)
  const wire = (x1, v0, v1, sag) => `<path d="M${f(px)} ${f(Y(v0))}Q${f((px + x1) / 2)} ${f(Y((v0 + v1) / 2 - sag * 2))} ${f(x1)} ${f(Y(v1))}"/>`
  const wires = `<g fill="none" stroke="${col(0.008, 0.01, 0.024)}" stroke-width="3">${wire(W + 80, 0.905, 0.935, 0.06)}${wire(W + 80, 0.862, 0.882, 0.07)}${wire(W + 80, 0.885, 0.785, 0.045)}${wire(-80, 0.905, 0.885, 0.03)}${wire(-80, 0.862, 0.892, 0.035)}</g>`

  // The shop.
  const ink = col(0.42, 0.3, 0.95)
  const word = col(0.13, 0.11, 0.36)
  let shelf = ''
  for (const [x0, x1] of [[0.19, 0.335], [0.492, 0.598]]) {
    shelf += box(SX, x0, x1, 0.338, 0.506, col(0.72, 0.71, 0.65))
    for (let row = 0; row < 4; row++) {
      shelf += box(SX, x0, x1, 0.338 + row * 0.042, 0.338 + row * 0.042 + 0.0063, col(0.9, 0.89, 0.84))
      for (let x = x0 + 0.0012; x + 0.0092 < x1; x += 0.0115) shelf += box(SX, x, x + 0.0092, 0.338 + row * 0.042 + 0.0067, 0.338 + row * 0.042 + 0.022 + 0.016 * rnd(), goods())
    }
  }
  let fridge = box(SX, 0.045, 0.17, 0.35, 0.535, col(0.8, 0.93, 1))
  for (let row = 0; row < 4; row++) {
    fridge += box(SX, 0.045, 0.17, 0.35 + row * 0.046, 0.35 + row * 0.046 + 0.0046, col(0.9, 0.96, 1))
    for (let k = 0; k < 9; k++) fridge += box(SX, 0.045 + k * 0.0139 + 0.0028, 0.045 + k * 0.0139 + 0.0111, 0.35 + row * 0.046 + 0.0074, 0.35 + row * 0.046 + 0.038, goods())
  }
  for (let k = 0; k < 4; k++) fridge += box(SX, 0.045 + k * 0.0417, 0.045 + k * 0.0417 + 0.003, 0.35, 0.535, col(0.3, 0.36, 0.46))
  let packets = box(SX, 0.36, 0.475, 0.45, 0.536, col(0.7, 0.69, 0.64))
  for (let row = 0; row < 6; row++) for (let x = 0.361; x + 0.006 < 0.475; x += 0.008) packets += box(SX, x, x + 0.006, 0.4525 + row * 0.0143, 0.4525 + row * 0.0143 + 0.01, goods())
  const lights = Array.from({ length: 7 }, (_, i) => box(SX, 0.04 + i * 0.085, 0.04 + i * 0.085 + 0.065, 0.548, 0.558, col(1, 1, 0.96)) + box(SX, 0.063 + i * 0.1, 0.077 + i * 0.1, 0.5735, 0.579, col(1, 0.97, 0.85))).join('')
  const shop =
    box(SX, 0, SHOP + 0.1, GROUND, 0.745, col(0.105, 0.115, 0.18)) +
    box(SX, -0.006, SHOP + 0.1, 0.74, 0.751, col(0.17, 0.18, 0.27)) +
    box(SX, 0.1, 0.18, 0.751, 0.792, col(0.06, 0.066, 0.11)) +
    box(SX, 0, SHOP + 0.1, 0.605, 0.7, col(0.96, 0.96, 1)) +
    box(SX, 0, SHOP + 0.1, 0.683, 0.7, col(1, 0.7, 0.18)) +
    box(SX, 0, SHOP + 0.1, 0.605, 0.619, col(0.48, 0.36, 0.98)) +
    // "24"
    box(SX, 0.368, 0.396, 0.6665, 0.674, ink) + box(SX, 0.3885, 0.396, 0.651, 0.674, ink) + box(SX, 0.368, 0.396, 0.6475, 0.655, ink) + box(SX, 0.368, 0.3755, 0.628, 0.651, ink) + box(SX, 0.368, 0.396, 0.628, 0.6355, ink) +
    box(SX, 0.403, 0.4105, 0.6475, 0.674, ink) + box(SX, 0.403, 0.431, 0.6475, 0.655, ink) + box(SX, 0.4235, 0.431, 0.628, 0.674, ink) +
    // The word, in four signs: ko, n, bi, ni.
    box(SX, 0.449, 0.477, 0.6665, 0.674, word) + box(SX, 0.4695, 0.477, 0.628, 0.674, word) + box(SX, 0.447, 0.477, 0.628, 0.6355, word) +
    line(SX, 0.489, 0.669, 0.497, 0.661, 0.0072, word) + line(SX, 0.488, 0.632, 0.515, 0.668, 0.0074, word) +
    box(SX, 0.527, 0.5345, 0.628, 0.668, word) + line(SX, 0.531, 0.652, 0.55, 0.657, 0.0072, word) + box(SX, 0.527, 0.553, 0.628, 0.6355, word) +
    `<circle cx="${f(SX(0.5475))}" cy="${f(Y(0.6715))}" r="2.6" fill="${word}"/><circle cx="${f(SX(0.5545))}" cy="${f(Y(0.6715))}" r="2.6" fill="${word}"/>` +
    box(SX, 0.572, 0.59, 0.659, 0.6665, word) + box(SX, 0.566, 0.596, 0.63, 0.6375, word) +
    box(SX, -0.012, SHOP + 0.1, 0.578, 0.605, col(0.07, 0.076, 0.13)) +
    // Inside.
    box(SX, 0.03, 0.6, GROUND, 0.578, col(0.95, 0.93, 0.84)) +
    box(SX, 0.03, 0.6, 0.558, 0.578, col(0.8, 0.79, 0.72)) +
    box(SX, 0.03, 0.6, GROUND, 0.338, col(0.78, 0.77, 0.7)) +
    lights + fridge + shelf + packets +
    box(SX, 0.383, 0.475, 0.338, 0.406, col(0.9, 0.88, 0.8)) + box(SX, 0.383, 0.475, 0.374, 0.386, col(0.5, 0.38, 0.95)) +
    box(SX, 0.389, 0.421, 0.406, 0.437, col(0.3, 0.2, 0.14)) + box(SX, 0.392, 0.418, 0.409, 0.434, col(1, 0.74, 0.34)) +
    box(SX, 0.432, 0.457, 0.406, 0.441, col(0.13, 0.14, 0.2)) + box(SX, 0.436, 0.451, 0.42, 0.434, col(0.4, 0.92, 0.7)) +
    box(SX, 0.2, 0.243, 0.345, 0.405, col(0.93, 0.27, 0.27)) + box(SX, 0.2, 0.243, 0.378, 0.39, col(1, 0.88, 0.35)) +
    box(SX, 0.562, 0.594, 0.34, 0.39, col(1, 0.84, 0.25)) + box(SX, 0.562, 0.594, 0.375, 0.39, col(0.9, 0.28, 0.3)) +
    // The doors, shut: two panes with a badge and a grip each.
    box(SX, 0.357, 0.473, 0.302, 0.54, '#9fb4c8', ' fill-opacity=".16"') +
    `<g fill="none" stroke="${col(0.12, 0.13, 0.2)}" stroke-width="3.6"><rect x="${f(SX(0.3588))}" y="${f(Y(0.538))}" width="${f(0.054 * H)}" height="${f(0.234 * H)}"/><rect x="${f(SX(0.4171))}" y="${f(Y(0.538))}" width="${f(0.054 * H)}" height="${f(0.234 * H)}"/></g>` +
    box(SX, 0.4045, 0.4082, 0.4, 0.462, col(0.8, 0.82, 0.86)) + box(SX, 0.4218, 0.4255, 0.4, 0.462, col(0.8, 0.82, 0.86)) +
    `<circle cx="${f(SX(0.386))}" cy="${f(Y(0.47))}" r="7.5" fill="${col(0.48, 0.36, 0.98)}"/><circle cx="${f(SX(0.444))}" cy="${f(Y(0.47))}" r="7.5" fill="${col(0.48, 0.36, 0.98)}"/>` +
    // The low panels, the frames, the sign over the door, and the piers.
    box(SX, 0.03, 0.35, GROUND, 0.326, col(0.16, 0.17, 0.25)) + box(SX, 0.48, 0.6, GROUND, 0.326, col(0.16, 0.17, 0.25)) +
    [[0.183, 0.188, 0.326], [0.345, 0.356, GROUND], [0.474, 0.485, GROUND]].map(([a, b, v0]) => box(SX, a, b, v0, 0.578, col(0.13, 0.14, 0.21))).join('') +
    box(SX, 0.356, 0.474, 0.54, 0.551, col(0.13, 0.14, 0.21)) +
    box(SX, 0.394, 0.436, 0.556, 0.572, col(0.25, 0.95, 0.55)) + box(SX, 0.4, 0.43, 0.5625, 0.5655, col(0.95, 1, 0.97)) +
    box(SX, 0, 0.03, GROUND, 0.578, col(0.17, 0.185, 0.27)) + box(SX, 0.6, SHOP + 0.1, GROUND, 0.578, col(0.17, 0.185, 0.27))

  // A vending machine.
  const vend = (x0, r, g, b) => {
    let s = box(XL, x0, x0 + 0.073, GROUND, 0.585, col(r * 0.5, g * 0.5, b * 0.5)) + box(XL, x0 + 0.068, x0 + 0.073, GROUND, 0.585, col(r * 0.28, g * 0.28, b * 0.28)) + box(XL, x0, x0 + 0.073, 0.568, 0.585, col(r * 0.72, g * 0.72, b * 0.72)) + box(XL, x0 + 0.01, x0 + 0.05, 0.5735, 0.58, col(0.95, 0.95, 0.97)) + box(XL, x0 + 0.007, x0 + 0.066, 0.425, 0.562, col(0.98, 0.97, 0.9))
    for (let row = 0; row < 3; row++) {
      const v0 = 0.425 + row * 0.0457
      s += box(XL, x0 + 0.007, x0 + 0.066, v0, v0 + 0.0073, col(0.2, 0.2, 0.26))
      for (let k = 0; k < 5; k++) {
        const bx = x0 + 0.007 + k * 0.0118
        s += box(XL, bx + 0.0028, bx + 0.009, v0 + 0.011, v0 + 0.0384, goods()) + box(XL, bx + 0.0042, bx + 0.0076, v0 + 0.0018, v0 + 0.0055, k % 3 ? col(0.35, 0.75, 1) : col(1, 0.35, 0.3))
      }
    }
    return s + box(XL, x0 + 0.007, x0 + 0.04, 0.36, 0.408, col(r * 0.66, g * 0.66, b * 0.66)) + box(XL, x0 + 0.011, x0 + 0.036, 0.378, 0.39, col(0.94, 0.94, 0.96)) + box(XL, x0 + 0.045, x0 + 0.066, 0.355, 0.41, col(0.08, 0.085, 0.12)) + box(XL, x0 + 0.05, x0 + 0.061, 0.391, 0.399, col(0.4, 1, 0.6)) + box(XL, x0 + 0.012, x0 + 0.061, 0.314, 0.344, col(0.015, 0.016, 0.03))
  }
  const machines = box(XL, 0, 0.257, 0.598, 0.612, col(0.1, 0.11, 0.17)) + vend(0.012, 0.86, 0.14, 0.17) + vend(0.092, 0.9, 0.92, 0.96) + vend(0.172, 0.12, 0.47, 0.8)

  // The pole and its lamp.
  const pole =
    box(XL, 0.256, 0.269, GROUND - 0.03, 1.02, col(0.07, 0.074, 0.1)) + box(XL, 0.256, 0.2595, GROUND - 0.03, 1.02, col(0.13, 0.135, 0.17)) +
    [0, 1].map((k) => box(XL, 0.256, 0.269, 0.335 + k * 0.04, 0.355 + k * 0.04, col(0.62, 0.5, 0.1))).join('') +
    box(XL, 0.214, 0.312, 0.9, 0.91, col(0.06, 0.064, 0.09)) + box(XL, 0.226, 0.3, 0.857, 0.866, col(0.06, 0.064, 0.09)) +
    box(XL, 0.269, 0.299, 0.752, 0.817, col(0.085, 0.09, 0.12)) +
    box(XL, 0.203, 0.257, 0.797, 0.803, col(0.08, 0.085, 0.12)) + box(XL, 0.187, 0.227, 0.786, 0.798, col(0.08, 0.085, 0.12)) +
    box(XL, 0.191, 0.223, 0.7805, 0.7865, col(1, 0.95, 0.8))
  const moths = [0, 1, 2].map((i) => `<circle cx="${f(XL(0.207))}" cy="${f(Y(0.772))}" r="2.4" fill="#fff3d6" style="animation:kn-moth${i} ${onTick(2.4 + i * 0.7)}s steps(${24 + i * 7},end) infinite"/>`).join('')

  // The bicycle, the umbrella stand, and the cat.
  const dark = col(0.018, 0.02, 0.036)
  const bike =
    `<g fill="none" stroke="${dark}" stroke-width="6"><circle cx="${f(SX(0.115))}" cy="${f(Y(0.342))}" r="39"/><circle cx="${f(SX(0.217))}" cy="${f(Y(0.342))}" r="39"/></g>` +
    [[0.152, 0.344, 0.142, 0.4], [0.152, 0.344, 0.199, 0.39], [0.144, 0.384, 0.199, 0.39], [0.115, 0.342, 0.152, 0.344], [0.115, 0.342, 0.143, 0.39], [0.217, 0.342, 0.201, 0.41], [0.191, 0.416, 0.212, 0.41], [0.102, 0.386, 0.14, 0.386], [0.152, 0.344, 0.16, 0.325]].map(([a, b, c, d]) => line(SX, a, b, c, d, 0.0052, dark)).join('') +
    box(SX, 0.129, 0.157, 0.4, 0.409, dark) +
    `<rect x="${f(SX(0.207))}" y="${f(Y(0.418))}" width="36" height="32" fill="none" stroke="${dark}" stroke-width="3"/>` +
    [0.216, 0.225, 0.234].map((x) => line(SX, x, 0.388, x, 0.416, 0.002, dark)).join('') + line(SX, 0.207, 0.402, 0.243, 0.402, 0.002, dark)
  const stand = box(SX, 0.4775, 0.4935, GROUND, 0.343, col(0.07, 0.074, 0.11)) + box(SX, 0.4792, 0.4822, 0.33, 0.404, col(0.78, 0.2, 0.26)) + box(SX, 0.4842, 0.4872, 0.33, 0.39, col(0.72, 0.8, 0.88)) + box(SX, 0.4892, 0.4922, 0.33, 0.398, col(0.92, 0.76, 0.2))
  const fur = col(0.03, 0.028, 0.04)
  const cat =
    `<g fill="${fur}"><ellipse cx="${f(SX(0.54))}" cy="${f(Y(0.3335))}" rx="22.5" ry="34"/><circle cx="${f(SX(0.54))}" cy="${f(Y(0.3755))}" r="18.6"/>` +
    `<path d="M${f(SX(0.514))} ${f(Y(0.383))}L${f(SX(0.5277))} ${f(Y(0.4085))}L${f(SX(0.5414))} ${f(Y(0.383))}zM${f(SX(0.5386))} ${f(Y(0.383))}L${f(SX(0.5523))} ${f(Y(0.4085))}L${f(SX(0.566))} ${f(Y(0.383))}z"/></g>` +
    `<path d="M${f(SX(0.557))} ${f(Y(0.3085))}L${f(SX(0.588))} ${f(Y(0.3065))}L${f(SX(0.597))} ${f(Y(0.322))}" fill="none" stroke="${fur}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<ellipse cx="${f(SX(0.54))}" cy="${f(Y(0.339))}" rx="8.5" ry="15.5" fill="${col(0.5, 0.5, 0.54)}"/>` +
    `<g fill="#ffe07a" style="animation:kn-blink ${onTick(5.7)}s steps(57,end) infinite"><circle cx="${f(SX(0.533))}" cy="${f(Y(0.3775))}" r="3"/><circle cx="${f(SX(0.547))}" cy="${f(Y(0.3775))}" r="3"/></g>`

  // Rain: one band of streaks, stacked up the window and slid down a band's height over and over.
  let band = ''
  for (let i = 0; i < 26; i++) { const x = rnd() * (W + 60), y = rnd() * 250, long = 16 + rnd() * 20; band += `<path d="M${f(x)} ${f(y)}l${f(-long * 0.14)} ${f(long)}"/>` }
  const rain = `<g stroke="#c9d6f5" stroke-width="1.5" stroke-opacity=".3" style="animation:kn-rain ${onTick(0.7)}s steps(7,end) infinite"><g id="knBand">${band}</g>${[1, 2, 3, 4].map((k) => `<use href="#knBand" y="${k * 250 - 500}"/>`).join('')}<use href="#knBand" y="500"/><use href="#knBand" y="750"/></g>`

  const road = Y(ROAD)
  return svgDoc({
    defs:
      `<linearGradient id="knSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.018, 0.028, 0.08)}"/><stop offset=".64" stop-color="${col(0.085, 0.062, 0.2)}"/><stop offset="1" stop-color="${col(0.04, 0.05, 0.13)}"/></linearGradient>` +
      `<linearGradient id="knWalk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0c8" stop-opacity=".62"/><stop offset="1" stop-color="#fff0c8" stop-opacity=".1"/></linearGradient>` +
      `<linearGradient id="knWalk2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bcd0ff" stop-opacity=".26"/><stop offset="1" stop-color="#bcd0ff" stop-opacity=".05"/></linearGradient>` +
      `<radialGradient id="knLamp"><stop offset="0" stop-color="#fff0cc" stop-opacity=".75"/><stop offset=".3" stop-color="#ffe7b0" stop-opacity=".2"/><stop offset="1" stop-color="#ffe7b0" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="knGlow"><stop offset="0" stop-color="#fff2d2" stop-opacity=".22"/><stop offset="1" stop-color="#fff2d2" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="knWet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(0.02, 0.024, 0.042)}" stop-opacity=".45"/><stop offset="1" stop-color="${col(0.02, 0.024, 0.042)}" stop-opacity=".9"/></linearGradient>` +
      `<clipPath id="knRoad"><rect y="${f(road)}" width="${W}" height="${f(H - road)}"/></clipPath>` +
      `<linearGradient id="knCalm"><stop offset=".1" stop-color="#03040a" stop-opacity=".42"/><stop offset=".2" stop-color="#03040a" stop-opacity="0"/><stop offset=".26" stop-color="#03040a" stop-opacity="0"/><stop offset=".41" stop-color="#03040a" stop-opacity=".7"/><stop offset=".8" stop-color="#03040a" stop-opacity=".7"/><stop offset=".865" stop-color="#03040a" stop-opacity="0"/></linearGradient>`,
    css:
      '@keyframes kn-rain{from{transform:translate(35px,-250px)}to{transform:translate(0,0)}}' +
      '@keyframes kn-buzz{0%,100%{opacity:1}38%{opacity:.82}40%{opacity:.4}44%{opacity:.95}70%{opacity:.86}}' +
      '@keyframes kn-blink{0%,96%{opacity:1}97%,99%{opacity:0}100%{opacity:1}}' +
      '@keyframes kn-moth0{0%,100%{transform:translate(-26px,6px)}25%{transform:translate(4px,-12px)}50%{transform:translate(28px,4px)}75%{transform:translate(-2px,14px)}}' +
      '@keyframes kn-moth1{0%,100%{transform:translate(20px,-8px)}30%{transform:translate(-18px,-2px)}60%{transform:translate(-6px,14px)}80%{transform:translate(16px,10px)}}' +
      '@keyframes kn-moth2{0%,100%{transform:translate(0,12px)}35%{transform:translate(24px,-6px)}65%{transform:translate(-22px,-10px)}}',
    body:
      `<rect width="${W}" height="${H}" fill="url(#knSky)"/>${far}` +
      `<g id="knTown">${flats}${neon}${house}${wires}` +
      `<rect y="${f(Y(GROUND + 0.002))}" width="${W}" height="${f((GROUND + 0.002 - ROAD - 0.006) * H)}" fill="${col(0.085, 0.092, 0.14)}"/>` +
      `<rect x="${f(SX(-0.02))}" y="${f(Y(GROUND))}" width="${f((SHOP + 0.02) * H)}" height="${f((GROUND - ROAD - 0.006) * H)}" fill="url(#knWalk)"/>` +
      `<rect x="${f(XL(-0.01))}" y="${f(Y(GROUND))}" width="${f(0.28 * H)}" height="${f((GROUND - ROAD - 0.006) * H)}" fill="url(#knWalk2)"/>` +
      `${shop}${machines}${pole}${bike}${stand}${cat}</g>` +
      `<rect y="${f(road - 6)}" width="${W}" height="12" fill="${col(0.07, 0.076, 0.11)}"/>` +
      `<rect y="${f(road + 6)}" width="${W}" height="${f(H - road - 6)}" fill="${col(0.02, 0.024, 0.042)}"/>` +
      `<g clip-path="url(#knRoad)"><use href="#knTown" transform="translate(0 ${f(2 * road + 8)}) scale(1 -1)" opacity=".55"/><rect y="${f(road)}" width="${W}" height="${f(H - road)}" fill="url(#knWet)"/></g>` +
      `<rect y="${f(Y(0.209))}" width="${W}" height="6" fill="${col(0.16, 0.17, 0.2)}" opacity=".7"/>` +
      `<circle cx="${f(XL(0.207))}" cy="${f(Y(0.784))}" r="150" fill="url(#knLamp)"/><ellipse cx="${f(SX(0.31))}" cy="${f(Y(0.48))}" rx="520" ry="330" fill="url(#knGlow)"/>${moths}` +
      rain +
      `<rect width="${W}" height="${H}" fill="url(#knCalm)"/>`,
  })
}
