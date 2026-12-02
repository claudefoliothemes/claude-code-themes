/** One line of readings from the system reader. A value the machine cannot give is null. */
export type Sample = {
  /** CPU load across all cores, 0 to 100. */
  cpu: number | null
  /** The CPU's clock speed right now, in MHz. */
  mhz: number | null
  /** CPU temperature in degrees Celsius. */
  temp: number | null
  /** Memory in use and installed, in MB. */
  memUsed: number | null
  memTotal: number | null
  /** Graphics card load, 0 to 100, its temperature in degrees Celsius, and its memory in MB. */
  gpu: number | null
  gpuTemp: number | null
  vramUsed: number | null
  vramTotal: number | null
}

/** The latest sample, with the last few CPU loads for the little chart. */
export type Reading = Sample & { history: number[] }

declare module 'claude-code' {
  interface PluginState {
    'system-monitor': {
      reading: Reading | null
    }
  }
}
