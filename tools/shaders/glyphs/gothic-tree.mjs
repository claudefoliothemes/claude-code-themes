// Writes the bare tree of Gothic Snowfall Live into its shader, between the "tree table" marks:
// every straight piece of every limb, how thick each is at its two ends and how level it lies,
// and where the ravens sit. The tree itself is in tools/scenes/_gothic-tree.mjs, which the still
// picture draws from too, so the two always agree.
// node tools/shaders/glyphs/gothic-tree.mjs [--print]
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PERCHES, pieces } from '../../scenes/_gothic-tree.mjs'

const SHADER = join(dirname(fileURLToPath(import.meta.url)), '..', 'gothic-snowfall-live.ts')
const n = (v) => +v.toFixed(4)
const rowsOf = (rows) => rows.map((r) => `  [${r.map(n).join(', ')}],`).join('\n')
const all = pieces()
const block =
  `// tree table: start\nconst LIMBS = ${all.length}\n` +
  `const SEG = table([\n${rowsOf(all.map((s) => s.slice(0, 4)))}\n])\n` +
  `const FAT = table([\n${rowsOf(all.map((s) => [s[4], s[5], s[6], 0]))}\n])\n` +
  `const PERCH = table([\n${rowsOf(PERCHES)}\n])\n// tree table: end`
if (process.argv.includes('--print')) console.log(block)
else {
  const text = readFileSync(SHADER, 'utf8')
  const a = text.indexOf('// tree table: start'), b = text.indexOf('// tree table: end')
  if (a < 0 || b < 0) throw new Error('marks not found')
  writeFileSync(SHADER, text.slice(0, a) + block + text.slice(b + '// tree table: end'.length))
  console.log(`${all.length} pieces of limb, ${PERCHES.length} perches`)
}
