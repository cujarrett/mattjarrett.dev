import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core'
import { DecimalPipe } from '@angular/common'
import { scrollScene } from '../../shared/scroll-scene'
import { Speed, clockAt, clockFace, span } from './speed'

// Two updates start on one clock. Automerge stops it in seconds, and mine runs on for hours.
// By hand on the left and automerge on the right, lined up with the bins below.
@Component({
  selector: 'app-speed-chart',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './speed-chart.html',
  styleUrl: './speed-chart.css',
})
export class SpeedChart {
  readonly speed = input.required<Speed>()

  // Seconds on the clock. Endless until a race starts, so the page shows the result.
  private readonly clock = signal(Infinity)
  protected readonly before = computed(() => this.side(this.speed().before))
  protected readonly latest = computed(() => this.side(this.speed().latest))

  private readonly host: HTMLElement = inject(ElementRef).nativeElement
  private frame = 0

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const moves = scrollScene(
        this.host,
        destroyRef,
        () => this.race(),
        () => {
          cancelAnimationFrame(this.frame)
          this.clock.set(0)
        },
      )
      if (moves && !this.frame) this.clock.set(0)
      destroyRef.onDestroy(() => cancelAnimationFrame(this.frame))
    })
  }

  // A running clock, then the plain number and its unit, so the number can be set much larger.
  private side(seconds: number) {
    const [value, unit] = span(seconds).split(' ')
    const done = this.clock() >= seconds
    return { done, unit, value: done ? value : clockFace(this.clock()) }
  }

  private race() {
    this.clock.set(0)
    const start = performance.now()
    const tick = (now: number) => {
      this.clock.set(clockAt(Math.max(0, now - start), this.speed()))
      if (!this.before().done || !this.latest().done) this.frame = requestAnimationFrame(tick)
    }
    this.frame = requestAnimationFrame(tick)
  }
}
