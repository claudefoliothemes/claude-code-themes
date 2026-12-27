// A stand-in for 'claude-code/shader' so a scalar-only theme shader can be run in Node to see
// roughly what it draws. Only what the two theme shaders use.
export const PI = Math.PI
export const abs = Math.abs, floor = Math.floor, sqrt = (v: number) => Math.sqrt(Math.max(0, v)), sin = Math.sin, cos = Math.cos, exp = Math.exp
export const fract = (v: number) => v - Math.floor(v)
export const min = Math.min, max = Math.max
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smoothstep = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
// A vec4 reads by lane (.x .y .z .w) or by index, as the rigs do.
class V4 {
  x: number; y: number; z: number; w: number
  constructor(x: number, y: number, z: number, w: number) { this.x = x; this.y = y; this.z = z; this.w = w }
  get 0() { return this.x }
  get 1() { return this.y }
  get 2() { return this.z }
  get 3() { return this.w }
}
export const vec4 = (r: number, g: number, b: number, a: number) => new V4(r, g, b, a) as V4 & number[]
export const vec2 = (x: number, y: number) => ({ x, y })
// A buffer. Until the rig steps it (advance, below) it is worked out on demand, which is all a
// buffer that is a plain function of time needs. Once stepped it keeps its texels between frames,
// as the app does: a pass that reads itself gets its last write, bilinear or nearest, with a
// mipmap pyramid built when a read asks for a level.
export let dt = 1 / 30
export let frame = 0
export let turn = 0
export let first = true
export const pow = (a: number, b: number) => Math.pow(Math.max(0, a), b)
export const mod = (a: number, b: number) => a - b * Math.floor(a / b)
export const tanh = Math.tanh, log = Math.log, sign = Math.sign
export const int = Math.trunc
export const step = (edge: number, x: number) => (x < edge ? 0 : 1)
// Buffers in a preview are this many times coarser than in the app, to keep the CPU run short.
export const preview = { coarse: 1 }
type Tex = { w: number; h: number; d: Float32Array }
type V2 = { x: number; y: number }
class Buf {
  tex: Tex | null = null
  mips: Tex[] | null = null
  o: any
  fn: any
  constructor(o: any, fn: any) { this.o = o ?? {}; this.fn = fn }
  dims(): [number, number] {
    if (this.o.size) return [this.o.size[0] ?? this.o.size.x, this.o.size[1] ?? this.o.size.y]
    const k = (this.o.scale ?? 1) / (this.o.once ? 1 : preview.coarse) // one made once is worth making sharp
    return [Math.max(1, Math.round(size.x * k)), Math.max(1, Math.round(size.y * k))]
  }
  get size() { const [w, h] = this.dims(); return { x: w, y: h } }
  pixel(i: number, j: number, w: number, h: number) {
    return { cell: { x: i, y: j }, uv: { x: (i + 0.5) / w, y: (j + 0.5) / h }, point: { x: ((i + 0.5) / w) * size.x, y: ((j + 0.5) / h) * size.y }, pixel: { x: i + 0.5, y: j + 0.5 }, px: size.x / w }
  }
  texel(t: Tex, i: number, j: number, out: number[], k: number) {
    if (this.o.wrap === 'repeat') { i = ((i % t.w) + t.w) % t.w; j = ((j % t.h) + t.h) % t.h } else { i = i < 0 ? 0 : i >= t.w ? t.w - 1 : i; j = j < 0 ? 0 : j >= t.h ? t.h - 1 : j }
    const a = (j * t.w + i) * 4
    out[0] += t.d[a]! * k; out[1] += t.d[a + 1]! * k; out[2] += t.d[a + 2]! * k; out[3] += t.d[a + 3]! * k
  }
  bilinear(t: Tex, uv: V2, out: number[], k: number) {
    if (this.o.filter === 'nearest') return this.texel(t, Math.floor(uv.x * t.w), Math.floor(uv.y * t.h), out, k)
    const x = uv.x * t.w - 0.5, y = uv.y * t.h - 0.5
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j
    this.texel(t, i, j, out, k * (1 - fx) * (1 - fy)); this.texel(t, i + 1, j, out, k * fx * (1 - fy))
    this.texel(t, i, j + 1, out, k * (1 - fx) * fy); this.texel(t, i + 1, j + 1, out, k * fx * fy)
  }
  level(n: number): Tex {
    if (!this.mips) this.mips = [this.tex!]
    while (this.mips.length <= n) {
      const a = this.mips[this.mips.length - 1]!
      const w = Math.max(1, a.w >> 1), h = Math.max(1, a.h >> 1), d = new Float32Array(w * h * 4)
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let c = 0; c < 4; c++) {
        const i1 = Math.min(a.w - 1, i * 2 + 1), j1 = Math.min(a.h - 1, j * 2 + 1)
        d[(j * w + i) * 4 + c] = (a.d[(j * 2 * a.w + i * 2) * 4 + c]! + a.d[(j * 2 * a.w + i1) * 4 + c]! + a.d[(j1 * a.w + i * 2) * 4 + c]! + a.d[(j1 * a.w + i1) * 4 + c]!) / 4
      }
      this.mips.push({ w, h, d })
      if (w === 1 && h === 1) break
    }
    return this.mips[Math.min(n, this.mips.length - 1)]!
  }
  at(cell: V2) {
    if (!this.tex) { const [w, h] = this.dims(); return this.fn(this.pixel(cell.x, cell.y, w, h)) }
    const out = [0, 0, 0, 0]
    this.texel(this.tex, Math.floor(cell.x), Math.floor(cell.y), out, 1)
    return vec4(out[0]!, out[1]!, out[2]!, out[3]!)
  }
  sample(uv: V2, lod = 0) {
    if (!this.tex) { const [w, h] = this.dims(); return this.fn(this.pixel(Math.floor(uv.x * w), Math.floor(uv.y * h), w, h)) }
    // The usual read, written out: four texels of the newest frame, clamped at the edge.
    if (lod <= 0 && this.o.filter !== 'nearest' && this.o.wrap !== 'repeat') {
      const t = this.tex, d = t.d, w = t.w, h = t.h
      const x = uv.x * w - 0.5, y = uv.y * h - 0.5
      const fi = Math.floor(x), fj = Math.floor(y), fx = x - fi, fy = y - fj
      const i0 = fi < 0 ? 0 : fi >= w ? w - 1 : fi, i1 = fi + 1 < 0 ? 0 : fi + 1 >= w ? w - 1 : fi + 1
      const j0 = fj < 0 ? 0 : fj >= h ? h - 1 : fj, j1 = fj + 1 < 0 ? 0 : fj + 1 >= h ? h - 1 : fj + 1
      const a = (j0 * w + i0) * 4, b = (j0 * w + i1) * 4, c = (j1 * w + i0) * 4, e = (j1 * w + i1) * 4
      const ka = (1 - fx) * (1 - fy), kb = fx * (1 - fy), kc = (1 - fx) * fy, ke = fx * fy
      return new V4(d[a]! * ka + d[b]! * kb + d[c]! * kc + d[e]! * ke, d[a + 1]! * ka + d[b + 1]! * kb + d[c + 1]! * kc + d[e + 1]! * ke, d[a + 2]! * ka + d[b + 2]! * kb + d[c + 2]! * kc + d[e + 2]! * ke, d[a + 3]! * ka + d[b + 3]! * kb + d[c + 3]! * kc + d[e + 3]! * ke) as V4 & number[]
    }
    const out = [0, 0, 0, 0]
    // The app's levels are counted on its own, finer, buffer.
    const l = Math.max(0, lod - (this.o.once ? 0 : Math.log2(preview.coarse)))
    if (l <= 0) this.bilinear(this.tex, uv, out, 1)
    else { const lo = Math.floor(l), f = l - lo; this.bilinear(this.level(lo), uv, out, 1 - f); if (f > 0) this.bilinear(this.level(lo + 1), uv, out, f) }
    return vec4(out[0]!, out[1]!, out[2]!, out[3]!)
  }
  baked = false
  step() {
    // A buffer made once is worked out on its first frame and kept.
    if (this.o.once && this.baked) return
    this.baked = true
    const [w, h] = this.dims()
    if (!this.tex || this.tex.w !== w || this.tex.h !== h) this.tex = { w, h, d: new Float32Array(w * h * 4) }
    for (let n = 0; n < (this.o.repeat ?? 1); n++) {
      turn = n
      const d = new Float32Array(w * h * 4)
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const c = this.fn(this.pixel(i, j, w, h))
        const a = (j * w + i) * 4
        if (this.o.float) { d[a] = c.x; d[a + 1] = c.y; d[a + 2] = c.z; d[a + 3] = c.w } else for (let k = 0; k < 4; k++) d[a + k] = Math.round(Math.max(0, Math.min(1, c[k])) * 255) / 255
      }
      this.tex = { w, h, d }
      this.mips = null
    }
    turn = 0
  }
}
export const buffer = (o: unknown, fn: unknown) => new Buf(o, fn)
// One frame of every buffer, in the order the shader lists them. Set the time first.
export const advance = (passes: unknown[], seconds = 1 / 30) => {
  dt = seconds
  // Every buffer starts empty, so one can read another (or itself) on the first frame.
  for (const p of passes) if (p instanceof Buf && !p.tex) { const [w, h] = p.dims(); p.tex = { w, h, d: new Float32Array(w * h * 4) } }
  for (const p of passes) if (p instanceof Buf) p.step()
  frame++
  first = false
}
export const size = { x: 1440, y: 900 }
export let time = 0
export const still = 0
export const pointers: { at: { x: number; y: number }; was?: { x: number; y: number }; age: number; gone: number; down: number; over?: number }[] = []
export const setTime = (t: number) => { time = t }
export const picture = (fn: (p: { point: { x: number; y: number }; px: number }) => number[]) => fn
// The picture, with what the rig needs to step the buffers before it: `advance(seconds)`, and
// `texels`, how many the buffers hold in all.
export const shader = (o: { passes: unknown[] }) => {
  const draw = o.passes[o.passes.length - 1] as any
  draw.advance = (seconds?: number) => advance(o.passes, seconds)
  draw.texels = () => o.passes.reduce((n: number, p) => (p instanceof Buf ? n + p.dims()[0] * p.dims()[1] : n), 0)
  return draw
}

// A table is plain rows here; a row of four reads as x, y, z, w, and a row of one is that number.
export const table = (rows: (number | number[])[], _kind?: string) => ({ at: (i: number): any => { const r = rows[Math.max(0, Math.min(rows.length - 1, Math.floor(i)))]!; if (typeof r === 'number') return r; return r.length === 1 ? r[0]! : { x: r[0]!, y: r[1]!, z: r[2]!, w: r[3]! } }, length: rows.length })

// The numbers a mod sets while its shader plays (`Shader`'s `values`). A preview has no mod, so a
// clock's hands stand at eight minutes past ten, and any other name is at its low end.
const HOUR_TURN = ((10 + 8 / 60) / 12) * 2 * Math.PI
const MINUTE_TURN = (8 / 60) * 2 * Math.PI
const PREVIEW_VALUES: Record<string, number> = { hourX: Math.sin(HOUR_TURN), hourY: Math.cos(HOUR_TURN), minuteX: Math.sin(MINUTE_TURN), minuteY: Math.cos(MINUTE_TURN) }
// A sky that follows the day (dayX, dayY: the time on a 24-hour dial) runs a whole day in twelve
// seconds here, starting at half past seven in the morning, so a preview shows every hour. A
// theme whose day needs longer to read gives its own in its `preview.scene` (dayLength, the
// seconds a day takes, and startHour), which render-previews hands over in the environment.
const DAY_SECONDS = Number(process.env.PREVIEW_DAY_SECONDS) || 12
const START_HOUR = process.env.PREVIEW_START_HOUR ? Number(process.env.PREVIEW_START_HOUR) : 7.5
const dayTurn = () => (((START_HOUR + ((time - 20.05) * 24) / DAY_SECONDS) / 24) % 1) * 2 * Math.PI
export const values = (ranges: Record<string, readonly [number, number]>): Record<string, number> => {
  const set: Record<string, number> = {}
  for (const name of Object.keys(ranges)) {
    if (name === 'dayX') Object.defineProperty(set, name, { get: () => Math.sin(dayTurn()), enumerable: true })
    else if (name === 'dayY') Object.defineProperty(set, name, { get: () => Math.cos(dayTurn()), enumerable: true })
    else set[name] = PREVIEW_VALUES[name] ?? ranges[name]![0]
  }
  return set
}

// The angle of a direction, as the shader's two-argument atan gives it.
export const atan = (y: number, x: number) => Math.atan2(y, x)
