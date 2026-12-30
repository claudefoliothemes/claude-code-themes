// The bare tree of Gothic Snowfall Live, shared by its shader and its still picture. Places are in
// window heights: x from the sidebar's edge, y up from the foot of the window. Each limb is a bent
// line that thins from `a` at its root to `b` at its tip (half its thickness).
// tools/shaders/glyphs/gothic-tree.mjs writes these into the shader.
export const TREE = [
  // The trunk, twisting, and its roots.
  { p: [[0.07, 0.07], [0.063, 0.16], [0.078, 0.245], [0.069, 0.325], [0.082, 0.4]], a: 0.0205, b: 0.0125 },
  { p: [[0.068, 0.092], [0.043, 0.078]], a: 0.011, b: 0.004 },
  { p: [[0.073, 0.092], [0.1, 0.079]], a: 0.011, b: 0.004 },
  // The low bough to the left, and its shoots.
  { p: [[0.071, 0.325], [0.04, 0.405], [0.006, 0.452], [-0.035, 0.515], [-0.058, 0.6]], a: 0.0105, b: 0.0026 },
  { p: [[0.006, 0.452], [-0.024, 0.444], [-0.052, 0.47]], a: 0.004, b: 0.0013 },
  { p: [[-0.035, 0.515], [-0.076, 0.532], [-0.102, 0.58]], a: 0.004, b: 0.0013 },
  { p: [[0.04, 0.405], [0.021, 0.475], [0.031, 0.535], [0.013, 0.598]], a: 0.005, b: 0.0013 },
  // The main bough, climbing past the moon.
  { p: [[0.082, 0.4], [0.093, 0.49], [0.074, 0.57], [0.088, 0.66], [0.07, 0.75], [0.083, 0.84], [0.072, 0.925]], a: 0.0122, b: 0.002 },
  // Two limbs that cross the moon, each with a raven on it.
  { p: [[0.074, 0.57], [0.047, 0.612], [0.013, 0.626], [-0.02, 0.655], [-0.05, 0.71], [-0.066, 0.78]], a: 0.0062, b: 0.0016 },
  { p: [[0.088, 0.66], [0.128, 0.7], [0.176, 0.706], [0.214, 0.742], [0.234, 0.8]], a: 0.0062, b: 0.0016 },
  { p: [[0.07, 0.75], [0.036, 0.8], [0.021, 0.87]], a: 0.004, b: 0.0012 },
  { p: [[0.083, 0.84], [0.111, 0.884], [0.105, 0.94]], a: 0.0034, b: 0.0011 },
  { p: [[0.128, 0.7], [0.146, 0.762], [0.171, 0.802]], a: 0.0034, b: 0.0011 },
  { p: [[-0.02, 0.655], [-0.026, 0.716], [-0.01, 0.764]], a: 0.003, b: 0.0011 },
  // The long low limb to the right, over the lamp.
  { p: [[0.073, 0.305], [0.114, 0.384], [0.158, 0.424], [0.204, 0.43], [0.25, 0.46], [0.284, 0.52]], a: 0.0102, b: 0.0022 },
  { p: [[0.158, 0.424], [0.174, 0.49], [0.2, 0.534], [0.195, 0.59]], a: 0.0044, b: 0.0013 },
  { p: [[0.25, 0.46], [0.276, 0.446], [0.305, 0.456]], a: 0.003, b: 0.0011 },
  { p: [[0.114, 0.384], [0.136, 0.36], [0.166, 0.356]], a: 0.0034, b: 0.0011 },
  { p: [[0.204, 0.43], [0.225, 0.47], [0.222, 0.512]], a: 0.003, b: 0.0011 },
]

// Where the ravens sit: which limb (its place in TREE), how far along x, which way the raven
// faces (1 right, -1 left), and where on its round it joins the others (radians).
const SEATS = [
  [14, 0.181, -1, 5.3],
  [8, 0.031, 1, 2.4],
  [9, 0.152, -1, 0.4],
]

// Every limb as straight pieces: [ax, ay, bx, by, ra, rb, flat], where `flat` is how level the
// piece lies (1 level, 0 upright), for the snow on it.
export const pieces = () => {
  const out = []
  for (const { p, a, b } of TREE) {
    const lens = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]))
    const whole = lens.reduce((s, l) => s + l, 0)
    let done = 0
    for (let i = 0; i + 1 < p.length; i++) {
      const ra = a + ((b - a) * done) / whole
      done += lens[i]
      const rb = a + ((b - a) * done) / whole
      const flat = Math.abs(p[i + 1][0] - p[i][0]) / lens[i]
      out.push([p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], ra, rb, flat])
    }
  }
  return out
}

// The ravens' perches: x, y (the top of the limb under their feet), facing, and place on the round.
export const PERCHES = SEATS.map(([limb, x, facing, phase]) => {
  const { p, a, b } = TREE[limb]
  const lens = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]))
  const whole = lens.reduce((s, l) => s + l, 0)
  let done = 0
  for (let i = 0; i + 1 < p.length; i++) {
    const [x0, y0] = p[i], [x1, y1] = p[i + 1]
    if ((x - x0) * (x - x1) <= 0) {
      const h = (x - x0) / (x1 - x0)
      const thick = a + ((b - a) * (done + lens[i] * h)) / whole
      return [x, y0 + (y1 - y0) * h + (thick * lens[i]) / Math.abs(x1 - x0) - 0.0008, facing, phase]
    }
    done += lens[i]
  }
  throw new Error('no limb under a raven at ' + x)
})
