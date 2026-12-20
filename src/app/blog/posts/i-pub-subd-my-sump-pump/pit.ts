// Levels run from 0 (dry) to 1 (full). Rates are a share of the pit per second.
export interface Pit {
  level: number
  pumping: boolean
}

export interface Flow {
  inflow: number
  outflow: number
}

export const FLOAT_ON = 0.8
export const FLOAT_OFF = 0.2
export const PUMP_WATTS = 700

export const restingPit: Pit = { level: FLOAT_OFF, pumping: false }

// The float switch has two heights, so the pump never flickers at one level.
export function stepPit(pit: Pit, seconds: number, flow: Flow): Pit {
  const change = (flow.inflow - (pit.pumping ? flow.outflow : 0)) * seconds
  const level = Math.min(1, Math.max(0, pit.level + change))
  if (!pit.pumping && level >= FLOAT_ON) return { level, pumping: true }
  if (pit.pumping && level <= FLOAT_OFF) return { level, pumping: false }
  return { level, pumping: pit.pumping }
}

export const pitWatts = (pit: Pit) => (pit.pumping ? PUMP_WATTS : 0)
