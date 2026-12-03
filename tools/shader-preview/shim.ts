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
export const vec4 = (r: number, g: number, b: number, a: number) => Object.assign([r, g, b, a], { x: r, y: g, z: b, w: a })
export const vec2 = (x: number, y: number) => ({ x, y })
// A buffer is worked out on demand here: the test rig has no frames to keep.
export const buffer = (_o: unknown, fn: (p: { cell: { x: number; y: number } }) => any) => ({ at: (cell: { x: number; y: number }) => fn({ cell }) })
export const size = { x: 1440, y: 900 }
export let time = 0
export const still = 0
export const pointers: { at: { x: number; y: number }; age: number; gone: number; down: number }[] = []
export const setTime = (t: number) => { time = t }
export const picture = (fn: (p: { point: { x: number; y: number }; px: number }) => number[]) => fn
export const shader = (o: { passes: unknown[] }) => o.passes[o.passes.length - 1]

// A table is plain rows here; a row of four reads as x, y, z, w.
export const table = (rows: number[][]) => ({ at: (i: number) => { const r = rows[Math.max(0, Math.min(rows.length - 1, Math.floor(i)))]!; return { x: r[0]!, y: r[1]!, z: r[2]!, w: r[3]! } }, length: rows.length })
