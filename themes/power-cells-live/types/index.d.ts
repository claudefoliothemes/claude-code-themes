// One plan limit: how much of it is used, 0 to 100, and when it starts over, in milliseconds.
export type Limit = { id: 'five_hour' | 'seven_day' | 'fable' | 'spend_limit'; used: number; resetsAt: number | null }
// The limits as last heard, when that was, and how many limit resets the account has saved. A null
// is a number nobody has told us.
export type Reading = { at: number; limits: Limit[]; resets: number | null }

declare module 'claude-code' {
  interface PluginState {
    'power-cells-live': { reading: Shaped<Reading> }
  }
}
