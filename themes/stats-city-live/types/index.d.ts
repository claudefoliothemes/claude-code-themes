// The numbers the city is drawn from.
export type Stats = {
  // Messages on each of the last 183 days, oldest first, today last.
  days: number[]
  // Noon today, in milliseconds: which day the last entry is.
  today: number
  // The most messages in a day.
  max: number
  favorite: string
  sessions: number
  active: number
  // The longest session, in seconds.
  longest: number
  busiest: number | null
  tokens: number
  streak: number
}
// What the backdrop shows: the numbers, or while there are none, a line saying why.
export type Shown = { stats: Stats | null; line: string; isRising: boolean }

declare module 'claude-code' {
  interface PluginState {
    'stats-city-live': { shown: Shaped<Shown> }
  }
}
