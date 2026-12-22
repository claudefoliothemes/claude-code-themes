// The engine room as the theme draws it, from made-up limits, for the previews and the build's
// checks. The real one shows each person's own (tools/shared/power-cells).
import { drawCells } from '../shared/power-cells/cells.ts'

export default function scene() {
  const now = new Date(2026, 11, 22, 13, 20).getTime()
  const limit = (id, used, at) => ({ id, used, resetsAt: at.getTime() })
  const thursday = new Date(2026, 11, 24, 9)

  return drawCells({ at: now, resets: 2, limits: [limit('five_hour', 36, new Date(2026, 11, 22, 15, 45)), limit('seven_day', 58, thursday), limit('fable', 22, thursday)] }, now)
}
