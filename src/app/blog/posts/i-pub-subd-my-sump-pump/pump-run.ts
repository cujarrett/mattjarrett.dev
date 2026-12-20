import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core'
import { frameLoop } from './frame-loop'
import { advance, begin, finish, HOPS, readout, restingRun, runsSeen } from './pipeline'
import { pitWatts } from './pit'
import { PitView } from './pit-view'

// Top edge of each hop in the drawing. The platform hops sit lower to clear their frame.
const TOPS = [4, 96, 160, 224, 288, 372, 436]
// Where each hop's line label sits. The two beside the frame stay outside it.
const LABELS = [0, 58, 148, 212, 276, 356, 424]
const HEIGHT = 40

// One pump run, followed hop by hop through the pipeline the post describes.
@Component({
  selector: 'app-pump-run',
  imports: [PitView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pump-run.html',
  styleUrl: './pump-run.css',
})
export class PumpRun {
  protected readonly run = signal(restingRun)
  protected readonly loop = frameLoop((seconds) => {
    this.run.update((run) => advance(run, seconds))
    return !this.run().done
  })

  protected readonly readout = computed(() => readout(this.run()))
  protected readonly button = computed(() => {
    if (!this.run().done) return 'Pump run in progress'
    return this.run().handled[0] ? 'Run it again' : 'Run the pump'
  })

  protected readonly summary =
    'The pipeline, top to bottom. The Shelly PM Mini Gen3 sends a webhook to sump-pump-bridge, an Api. ' +
    'The bridge publishes to home-appliances, a Topic. sump-pump-monitor, a Subscription, filters it. ' +
    'sump-pump-consumer, an Api, reads it and exposes metrics. Prometheus scrapes them and Grafana shows them.'

  protected readonly hops = computed(() => {
    const run = this.run()
    const values = [
      `${pitWatts(run.pit)} W`,
      run.states[1],
      `${run.handled[2]} stored`,
      `${run.handled[3]} delivered`,
      `runs ${runsSeen(run.handled[4])}`,
      `runs ${runsSeen(run.handled[5])}`,
      run.states[6] === 'running' ? 'Running' : 'Idle',
    ]
    return HOPS.map((hop, i) => ({
      ...hop,
      value: values[i],
      top: TOPS[i],
      middle: TOPS[i] + HEIGHT / 2,
      gap: LABELS[i],
      active: !run.done && run.packet?.hop === i,
    }))
  })

  // A list, so a new event gets a new dot and does not slide back up the line.
  protected readonly packets = computed(() => {
    const packet = this.run().packet
    return packet ? [{ id: packet.id, y: TOPS[packet.hop] + HEIGHT / 2 }] : []
  })

  protected start() {
    if (!this.run().done) return
    const run = begin(this.run())
    this.run.set(this.loop.reducedMotion() ? finish(run) : run)
    this.loop.start()
  }
}
