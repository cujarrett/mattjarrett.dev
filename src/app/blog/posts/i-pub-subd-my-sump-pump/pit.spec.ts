import { FLOAT_OFF, FLOAT_ON, pitWatts, restingPit, stepPit } from './pit'

const flow = { inflow: 0.3, outflow: 0.9 }

describe('stepPit', () => {
  it('fills while the pump is idle', () => {
    expect(stepPit(restingPit, 1, flow)).toEqual({ level: 0.5, pumping: false })
  })

  it('starts the pump when the water lifts the float', () => {
    const pit = stepPit({ level: 0.7, pumping: false }, 1, flow)
    expect(pit.pumping).toBe(true)
    expect(pit.level).toBeGreaterThanOrEqual(FLOAT_ON)
  })

  it('keeps pumping between the two float heights', () => {
    expect(stepPit({ level: 0.6, pumping: true }, 0.1, flow).pumping).toBe(true)
  })

  it('stops the pump when the pit is low', () => {
    const pit = stepPit({ level: 0.25, pumping: true }, 1, flow)
    expect(pit.pumping).toBe(false)
    expect(pit.level).toBeLessThanOrEqual(FLOAT_OFF)
  })

  it('never leaves the pit', () => {
    expect(stepPit({ level: 0.9, pumping: false }, 10, flow).level).toBe(1)
    expect(stepPit({ level: 0.3, pumping: true }, 10, { ...flow, inflow: 0 }).level).toBe(0)
  })
})

describe('pitWatts', () => {
  it('draws power only while pumping', () => {
    expect(pitWatts(restingPit)).toBe(0)
    expect(pitWatts({ level: 0.8, pumping: true })).toBe(700)
  })
})
