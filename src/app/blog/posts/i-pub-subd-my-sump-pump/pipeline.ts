import { Pit, pitWatts, PUMP_WATTS, restingPit, stepPit } from './pit'

export type PumpState = 'running' | 'idle'

export const WATTS_THRESHOLD = 300
export const HOP_SECONDS = 1.2
// The pump has to outlast one event's trip, so the two events never overlap.
const FLOW = { inflow: 0.25, outflow: 0.32 }

// The bridge publishes only when a reading crosses the threshold.
export function transition(before: number, now: number): PumpState | null {
  const was = before >= WATTS_THRESHOLD
  const is = now >= WATTS_THRESHOLD
  if (was === is) return null
  return is ? 'running' : 'idle'
}

export interface Hop {
  name: string
  kind: string
  group: 'home' | 'platform' | 'metrics'
  // The label on the line that leads into this hop.
  edge: string
}

export const HOPS: readonly Hop[] = [
  { name: 'Shelly PM Mini Gen3', kind: '', group: 'home', edge: '' },
  { name: 'sump-pump-bridge', kind: 'Api', group: 'platform', edge: 'webhook' },
  { name: 'home-appliances', kind: 'Topic', group: 'platform', edge: 'publish' },
  { name: 'sump-pump-monitor', kind: 'Subscription', group: 'platform', edge: 'filter' },
  { name: 'sump-pump-consumer', kind: 'Api', group: 'platform', edge: 'read' },
  { name: 'Prometheus', kind: '', group: 'metrics', edge: 'metrics' },
  { name: 'Grafana', kind: '', group: 'metrics', edge: '' },
]

export interface Packet {
  id: number
  state: PumpState
  hop: number
  age: number
}

export interface Run {
  pit: Pit
  raining: boolean
  clock: number
  startedAt: number
  lastRun: number
  packet: Packet | null
  waiting: PumpState[]
  // Per hop: how many events it has handled, and the last state it saw.
  handled: number[]
  states: PumpState[]
  done: boolean
}

export const restingRun: Run = {
  pit: restingPit,
  raining: false,
  clock: 0,
  startedAt: 0,
  lastRun: 0,
  packet: null,
  waiting: [],
  handled: HOPS.map(() => 0),
  states: HOPS.map(() => 'idle'),
  done: true,
}

// Counters carry over, so a second press shows runs_total go to 2.
export function begin(run: Run): Run {
  return {
    ...run,
    pit: restingPit,
    raining: true,
    clock: 0,
    packet: null,
    waiting: [],
    done: false,
  }
}

// Events alternate running, idle. Only a running event counts as a run.
export const runsSeen = (handled: number) => Math.ceil(handled / 2)

function arrive(run: Run, packet: Packet): Run {
  return {
    ...run,
    packet,
    handled: run.handled.map((count, hop) => (hop === packet.hop ? count + 1 : count)),
    states: run.states.map((state, hop) => (hop === packet.hop ? packet.state : state)),
  }
}

function movePacket(run: Run, seconds: number): Run {
  const packet = run.packet
  if (packet) {
    const age = packet.age + seconds
    if (age < HOP_SECONDS) return { ...run, packet: { ...packet, age } }
    if (packet.hop < HOPS.length - 1) return arrive(run, { ...packet, hop: packet.hop + 1, age: 0 })
  }
  const [state, ...waiting] = run.waiting
  if (state) return arrive({ ...run, waiting }, { id: run.handled[0] + 1, state, hop: 0, age: 0 })
  return { ...run, done: packet !== null && !run.raining && !run.pit.pumping }
}

export function advance(run: Run, seconds: number): Run {
  if (run.done) return run
  const pit = stepPit(run.pit, seconds, { ...FLOW, inflow: run.raining ? FLOW.inflow : 0 })
  const clock = run.clock + seconds
  const event = transition(pitWatts(run.pit), pitWatts(pit))
  return movePacket(
    {
      ...run,
      pit,
      clock,
      waiting: event ? [...run.waiting, event] : run.waiting,
      startedAt: event === 'running' ? clock : run.startedAt,
      lastRun: event === 'idle' ? clock - run.startedAt : run.lastRun,
      // One pump cycle per press.
      raining: run.raining && event !== 'idle',
    },
    seconds,
  )
}

// The end state, for readers who asked for no motion.
export function finish(run: Run): Run {
  let next = run
  for (let i = 0; i < 5000 && !next.done; i++) next = advance(next, 0.05)
  return next
}

export interface Readout {
  text: string
  lines: string[]
}

export function readout(run: Run): Readout {
  const packet = run.packet
  if (!packet) {
    return run.done
      ? { text: 'The pump is idle.', lines: ['0 W'] }
      : { text: 'Water fills the pit.', lines: ['0 W'] }
  }
  const on = packet.state === 'running'
  const watts = on ? PUMP_WATTS : 0
  const runs = runsSeen(run.handled[packet.hop])
  const metrics = [`sump_pump_running ${on ? 1 : 0}`, `sump_pump_runs_total ${runs}`]
  switch (packet.hop) {
    case 0:
      return {
        text: on
          ? 'The float lifts. The pump starts and draws about 700 W.'
          : 'The pit is low. The pump stops and draws 0 W.',
        lines: [`Shelly PM Mini Gen3: ${watts} W`],
      }
    case 1:
      return {
        text: `The webhook reaches sump-pump-bridge. It sees ${on ? 'idle → running' : 'running → idle'}.`,
        lines: [`${watts} W, threshold ${WATTS_THRESHOLD} W`],
      }
    case 2:
      return {
        text: 'The bridge publishes to the home-appliances Topic.',
        lines: [`home.appliance.sump-pump.${packet.state}`, `{"watts":${watts}}`],
      }
    case 3:
      return {
        text: 'The sump-pump-monitor Subscription matches the subject.',
        lines: ['filterSubject: home.appliance.sump-pump.>'],
      }
    case 4:
      return {
        text: 'sump-pump-consumer reads the event, updates its metrics and acks.',
        lines: metrics,
      }
    case 5:
      return { text: 'Prometheus scrapes the consumer.', lines: metrics }
    default:
      return on
        ? { text: 'Grafana shows the pump as Running.', lines: [`Runs: ${runs}`] }
        : {
            text: 'Grafana shows the pump as Idle.',
            lines: [`Runs: ${runs}`, `Last run: ${Math.round(run.lastRun)} s`],
          }
  }
}
