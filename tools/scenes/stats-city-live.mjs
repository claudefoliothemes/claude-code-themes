// The city as the theme draws it, from made-up numbers, for the previews and the build's checks.
// The real one is drawn on each computer from its own history (tools/shared/stats-city).
import { drawCity } from '../shared/stats-city/city.ts'
import { DAYS } from '../shared/stats-city/tally.ts'

export default function scene() {
  const today = new Date(2026, 11, 22, 12).getTime()
  let seed = 7
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const days = Array.from({ length: DAYS }, (_, i) => {
    const weekday = new Date(today - (DAYS - 1 - i) * 86_400_000).getDay()
    const isWeekend = weekday === 0 || weekday === 6
    const usual = 300 + 900 * (i / DAYS) + 500 * Math.sin(i / 13)
    const isOff = next() < (isWeekend ? 0.45 : 0.07)
    const n = Math.max(20, usual * (0.35 + 1.5 * next() * next()) * (isWeekend ? 0.5 : 1)) + (next() < 0.05 ? 1500 * next() : 0)

    return isOff && i < DAYS - 12 ? 0 : Math.round(n)
  })
  days[DAYS - 1] = 1284
  const max = Math.max(...days)
  let streak = 0
  while (days[DAYS - 1 - streak] > 0) streak++

  return drawCity({
    days, today, max, streak, favorite: 'Opus 5.6', sessions: 212, active: days.filter((n) => n > 0).length,
    longest: 9 * 86_400 + 4 * 3600, busiest: today - (DAYS - 1 - days.indexOf(max)) * 86_400_000, tokens: 8.4e9,
  }, true)
}
