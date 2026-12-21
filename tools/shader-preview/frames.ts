// node tools/shader-preview/frames.ts <shader name> <out dir> <count> [fps] [start seconds]
// Runs a theme shader on the CPU and writes <count> PNG frames (f000.png ...), so a preview can
// show what the shader draws without the app or a GPU. It works for the shaders in this repo
// because they are written with plain numbers; ./shim.ts stands in for 'claude-code/shader',
// buffers that last between frames included.
// Run with a Node that strips TypeScript types (22.18 or newer).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { crc32, deflateSync } from 'node:zlib'

import { preview, setTime, size } from './shim.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const [name, outDir, count = '1', fps = '10', start = '20.05', part = ''] = process.argv.slice(2)
if (!name || !outDir) throw new Error('usage: frames.ts <shader name> <out dir> <count> [fps] [start seconds]')

// The shader imports 'claude-code/shader'; a copy that imports the stand-in runs here.
const copy = join(HERE, `_${name}-${process.pid}.ts`)
const source = readFileSync(join(HERE, '..', 'shaders', `${name}.ts`), 'utf8')
writeFileSync(copy, source.replaceAll("'claude-code/shader'", "'./shim.ts'"))
// A buffer that reads itself (it names its type to do so) has to be played, however small.
const remembers = [...source.matchAll(/const (\w+): Buffer = buffer\(/g)].some((m) => {
  const body = source.slice(m.index, source.indexOf('\n})', m.index))
  return body.includes(`${m[1]}.at(`) || body.includes(`${m[1]}.sample(`)
})
// Nothing to remember: each frame stands alone, so the frames are shared out between a few
// processes. `part` is which share this one has, as "2/5".
const SHARES = 5
if (!remembers && !part && Number(count) > SHARES) {
  const { spawn } = await import('node:child_process')
  rmSync(copy)
  const codes = await Promise.all(Array.from({ length: SHARES }, (_, n) => new Promise<number>((done) => {
    spawn(process.execPath, [fileURLToPath(import.meta.url), name, outDir, count, fps, start, `${n}/${SHARES}`], { stdio: ['ignore', 'ignore', 'inherit'] }).on('close', (code) => done(code ?? 1))
  })))
  if (codes.some((code) => code !== 0)) throw new Error('a share of the frames failed')
  console.log(`${name}: ${count} shader frames`)
  process.exit(0)
}
const [share, shares] = part ? part.split('/').map(Number) : [0, 1]
type Draw = ((p: { point: { x: number; y: number }; px: number }) => number[]) & { advance?: (seconds: number) => void; texels?: () => number }
const draw = (await import(pathToFileURL(copy).href)).default as Draw
rmSync(copy)

// The preview window is 1600 x 1000 points; the frames are drawn at 1280 x 800.
size.x = 1600
size.y = 1000
const W = 1280, H = 800, scale = size.x / W

const chunk = (type: string, data: Buffer) => {
  const head = Buffer.alloc(4)
  head.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const tail = Buffer.alloc(4)
  tail.writeUInt32BE(crc32(body) >>> 0)
  return Buffer.concat([head, body, tail])
}
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(W, 0)
ihdr.writeUInt32BE(H, 4)
ihdr[8] = 8
ihdr[9] = 2

// A shader whose buffers remember (a fluid, a trail) has to be played, not just asked: it is
// stepped at 30 frames a second from a few seconds before the first frame, on buffers 1.5 times
// coarser than the app's to keep the run to minutes. A small buffer that is a plain function of
// time (a row of fireflies, say, under 1024 texels) needs none of this and is worked out as it
// is read. A big buffer that is a plain function of time is worked out once a frame, as sharp as
// the app's.
const played = draw.advance !== undefined && draw.texels !== undefined && (remembers || draw.texels() > 1024)
const STEP = 1 / 30
let clock = Math.max(0, Number(start) - 14)
if (played && remembers) preview.coarse = 1.5
const playTo = (seconds: number) => {
  if (!remembers) {
    setTime(seconds)
    draw.advance!(STEP)
    return
  }
  while (clock < seconds - 1e-6) {
    clock = Math.min(seconds, clock + STEP)
    setTime(clock)
    draw.advance!(STEP)
  }
}

mkdirSync(outDir, { recursive: true })
for (let i = share!; i < Number(count); i += shares!) {
  if (played) playTo(Number(start) + i / Number(fps))
  setTime(Number(start) + i / Number(fps))
  const raw = Buffer.alloc((W * 3 + 1) * H)
  for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) {
    // y points up in a shader.
    const c = draw({ point: { x: (k + 0.5) * scale, y: (H - j - 0.5) * scale }, px: scale })
    const at = j * (W * 3 + 1) + 1 + k * 3
    raw[at] = Math.max(0, Math.min(255, Math.round(c[0]! * 255)))
    raw[at + 1] = Math.max(0, Math.min(255, Math.round(c[1]! * 255)))
    raw[at + 2] = Math.max(0, Math.min(255, Math.round(c[2]! * 255)))
  }
  writeFileSync(join(outDir, `f${String(i).padStart(3, '0')}.png`), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 3 })), chunk('IEND', Buffer.alloc(0))]))
}
console.log(`${name}: ${count} shader frames`)
