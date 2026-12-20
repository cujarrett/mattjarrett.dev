import {
  advance,
  begin,
  finish,
  HOP_SECONDS,
  HOPS,
  readout,
  restingRun,
  Run,
  runsSeen,
  transition,
} from './pipeline'

// Steps until the travelling event reaches the hop, or the run ends.
function runUntil(run: Run, state: string, hop: number): Run {
  let next = run
  for (let i = 0; i < 5000 && !next.done; i++) {
    if (next.packet?.state === state && next.packet.hop === hop) return next
    next = advance(next, 0.05)
  }
  return next
}

describe('transition', () => {
  it('reports a change only when the reading crosses the threshold', () => {
    expect(transition(0, 700)).toBe('running')
    expect(transition(700, 0)).toBe('idle')
    expect(transition(0, 120)).toBeNull()
    expect(transition(700, 650)).toBeNull()
  })
})

describe('runsSeen', () => {
  it('counts one run for each running and idle pair', () => {
    expect([0, 1, 2, 3].map(runsSeen)).toEqual([0, 1, 1, 2])
  })
})

describe('advance', () => {
  it('does nothing at rest', () => {
    expect(advance(restingRun, 1)).toBe(restingRun)
  })

  it('sends no event while the pit fills', () => {
    const run = advance(begin(restingRun), 1)
    expect(run.packet).toBeNull()
    expect(run.pit.level).toBeGreaterThan(restingRun.pit.level)
  })

  it('sends a running event from the first hop when the pump starts', () => {
    const run = runUntil(begin(restingRun), 'running', 0)
    expect(run.pit.pumping).toBe(true)
    expect(run.handled).toEqual([1, 0, 0, 0, 0, 0, 0])
  })

  it('moves the event one hop at a time', () => {
    const start = runUntil(begin(restingRun), 'running', 0)
    const nearly = advance(start, HOP_SECONDS - 0.01)
    expect(nearly.packet?.hop).toBe(0)
    expect(advance(nearly, 0.02).packet?.hop).toBe(1)
  })

  it('holds the idle event until the running event has arrived', () => {
    const run = runUntil(begin(restingRun), 'idle', 0)
    expect(run.handled.at(-1)).toBe(1)
    expect(run.states.at(-1)).toBe('running')
  })
})

describe('finish', () => {
  it('ends with both events at every hop and the pump idle', () => {
    const run = finish(begin(restingRun))
    expect(run.done).toBe(true)
    expect(run.pit.pumping).toBe(false)
    expect(run.handled).toEqual(HOPS.map(() => 2))
    expect(run.states).toEqual(HOPS.map(() => 'idle'))
    expect(run.lastRun).toBeGreaterThan(HOP_SECONDS * (HOPS.length - 1))
  })

  it('keeps the totals on a second run', () => {
    const run = finish(begin(finish(begin(restingRun))))
    expect(runsSeen(run.handled[4])).toBe(2)
  })
})

describe('readout', () => {
  it('describes the resting pump', () => {
    expect(readout(restingRun).text).toBe('The pump is idle.')
  })

  it('shows the subject and body the bridge publishes', () => {
    const run = runUntil(begin(restingRun), 'running', 2)
    expect(readout(run).lines).toEqual(['home.appliance.sump-pump.running', '{"watts":700}'])
  })

  it('ends on the dashboard with the run count and length', () => {
    const run = finish(begin(restingRun))
    expect(readout(run).text).toBe('Grafana shows the pump as Idle.')
    expect(readout(run).lines[0]).toBe('Runs: 1')
    expect(readout(run).lines[1]).toMatch(/^Last run: \d+ s$/)
  })
})
