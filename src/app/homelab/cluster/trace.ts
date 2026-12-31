import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core'
import { Span, Tick, areaPoints, pointsOf, sparkCoords, yOf } from '../charts'

export interface Line {
  values: (number | null)[]
  color: string
}

const HEIGHT = 44

// Lines over time: a faint grid, a dot on each latest sample, and a crosshair that
// every trace on the page shares through the cursor index.
@Component({
  selector: 'app-trace',
  templateUrl: './trace.html',
  styleUrl: './trace.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Trace {
  readonly lines = input.required<Line[]>()
  readonly span = input.required<Span>()
  readonly ticks = input<Tick[]>([])
  readonly yTicks = input<number[]>([])
  // Where trouble starts. The red line shows only when it is inside the span.
  readonly limit = input<number | null>(null)
  readonly fill = input(false)
  // Sample index under the pointer, shared across traces. Null when nothing is hovered.
  readonly cursor = input<number | null>(null)
  readonly stamp = input('')
  readonly scrub = output<number | null>()

  protected readonly height = HEIGHT
  protected readonly active = signal(false)

  protected readonly layers = computed(() =>
    this.lines().map(({ values, color }) => {
      const coords = sparkCoords(values, HEIGHT, this.span())
      const points = pointsOf(coords)
      const ys = coords.map((c, i) => (values[i] === null ? null : (c.y / HEIGHT) * 100))
      const latest = ys.reduce<number>((at, y, i) => (y === null ? at : i), -1)
      return {
        color,
        points,
        area: areaPoints(points, HEIGHT),
        ys,
        head: latest < 0 ? null : { x: coords[latest].x, y: ys[latest] },
      }
    }),
  )

  protected readonly yAxis = computed(() =>
    this.yTicks().map((value) => {
      const y = yOf(value, this.span(), HEIGHT)
      return { value, y, top: (y / HEIGHT) * 100 }
    }),
  )

  protected readonly limitY = computed(() => {
    const limit = this.limit()
    return limit === null || limit > this.span().hi ? null : yOf(limit, this.span(), HEIGHT)
  })

  protected readonly at = computed(() => {
    const i = this.cursor()
    const n = this.lines()[0]?.values.length ?? 0
    if (i === null || i >= n || n < 2) return null
    return {
      x: (i / (n - 1)) * 100,
      marks: this.layers().flatMap((l) => {
        const y = l.ys[i] ?? null
        return y === null ? [] : [{ y, color: l.color }]
      }),
    }
  })

  protected point(e: PointerEvent) {
    const n = this.lines()[0]?.values.length ?? 0
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
    if (n < 2 || box.width === 0) return
    this.active.set(true)
    const share = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width))
    this.scrub.emit(Math.round(share * (n - 1)))
  }

  protected leave(e: PointerEvent) {
    this.active.set(false)
    // Moving onto another trace sets the cursor there, so keep it rather than blink it out.
    const next = e.relatedTarget instanceof Element ? e.relatedTarget : null
    if (next?.closest('app-trace')) return
    this.scrub.emit(null)
  }
}
