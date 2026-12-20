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
import { Speed, span } from './speed'

// Seconds the automerge number takes to fall from the by-hand time to its own.
const FALL = 1.8

// The month-over-month result. By hand on the left and automerge on the right,
// lined up with the bins below. The automerge time falls from the by-hand time as it scrolls in.
@Component({
  selector: 'app-speed-chart',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './speed-chart.html',
  styleUrl: './speed-chart.css',
  host: { '[class.done]': 'done()' },
})
export class SpeedChart {
  readonly speed = input.required<Speed>()

  // 0 at the by-hand time, 1 at the automerge time. Starts at 1 so the prerendered page is right.
  private readonly progress = signal(1)
  protected readonly done = computed(() => this.progress() >= 1)
  // Number and unit apart, so the number can be set much larger.
  protected readonly before = computed(() => span(this.speed().before).split(' '))
  // The fall counts in seconds all the way, so the number only ever goes down.
  // Even on a log scale, so the thousands, hundreds and tens each get their moment.
  protected readonly latest = computed(() => {
    const { before, latest } = this.speed()
    if (this.done()) return span(latest).split(' ')
    const seconds = Math.round(before * (latest / before) ** this.progress())
    return [seconds.toLocaleString('en-US'), 'seconds']
  })
  // A long number is set smaller, so it grows as it falls and always fits its column.
  protected readonly fit = computed(() => Math.min(1, 3 / this.latest()[0].length))

  private readonly host: HTMLElement = inject(ElementRef).nativeElement
  private frame = 0

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const win = this.host.ownerDocument.defaultView
      if (!win || win.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      destroyRef.onDestroy(() => win.cancelAnimationFrame(this.frame))
      this.progress.set(0)
      let running = false
      // Scrolling down to it starts the fall. Scrolling back up resets it for next time.
      const check = () => {
        const box = this.host.getBoundingClientRect()
        const middle = (box.top + box.bottom) / 2 / win.innerHeight
        if (middle < 0.75 && box.bottom > 0 && !running) {
          running = true
          const start = win.performance.now()
          const tick = (now: number) => {
            const t = Math.min((now - start) / 1000 / FALL, 1)
            // Eases out, so the last seconds land softly.
            this.progress.set(1 - (1 - t) ** 3)
            if (t < 1) this.frame = win.requestAnimationFrame(tick)
          }
          this.frame = win.requestAnimationFrame(tick)
        } else if (middle > 1.05 && running) {
          running = false
          win.cancelAnimationFrame(this.frame)
          this.progress.set(0)
        }
      }
      win.addEventListener('scroll', check, { passive: true })
      check()
      destroyRef.onDestroy(() => win.removeEventListener('scroll', check))
    })
  }
}
