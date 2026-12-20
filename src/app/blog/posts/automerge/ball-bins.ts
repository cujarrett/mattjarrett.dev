import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  signal,
} from '@angular/core'
import { DecimalPipe } from '@angular/common'
import { Pile, levelHeight, pourAt } from './floor'

export interface Bin {
  label: string
  groups: { who: 'me' | 'renovate'; count: number; label: string }[]
}

// Seconds from the first ball falling to the last.
const POUR = 3
// Simulation steps a second. Two a frame on a 60 Hz screen.
const STEPS = 120
// Speed in pixels a step below which a ball counts as still.
const RESTING = 0.02

// Each bin fills with one ball per merge, falling from across its whole width.
@Component({
  selector: 'app-ball-bins',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ball-bins.html',
  styleUrl: './ball-bins.css',
})
export class BallBins {
  readonly title = input.required<string>()
  readonly bins = input.required<Bin[]>()

  // hold: bins wait empty. pour: balls fall. rise: balls float back up and out.
  // still: no motion, the piles sit in place.
  protected readonly state = signal<'still' | 'hold' | 'pour' | 'rise'>('hold')

  private readonly host: HTMLElement = inject(ElementRef).nativeElement
  private frame = 0
  private piles: Pile[] = []
  private draw: () => void = () => undefined

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const win = this.host.ownerDocument.defaultView
      if (!win) return
      destroyRef.onDestroy(() => win.cancelAnimationFrame(this.frame))
      // The bins take their full height before any ball falls, so the page never shifts.
      this.size()
      if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.state.set('still')
        return
      }
      // Scrolling down to the bins pours the balls. Scrolling back up floats them out again.
      // The two lines sit apart, so a small scroll near one of them cannot flicker.
      const check = () => {
        const box = this.host.getBoundingClientRect()
        const middle = (box.top + box.bottom) / 2 / win.innerHeight
        if (middle < 0.75 && box.bottom > 0 && this.state() !== 'pour') {
          this.state.set('pour')
          this.fill(win, true)
        } else if (middle > 0.9 && this.state() === 'pour') {
          this.state.set('rise')
          this.rise(win)
        }
      }
      win.addEventListener('scroll', check, { passive: true })
      check()
      destroyRef.onDestroy(() => win.removeEventListener('scroll', check))
    })
    // New numbers resize the bins. With reduced motion the piles also redraw, already settled.
    effect(() => {
      this.bins()
      const win = this.host.ownerDocument.defaultView
      if (!win || !this.canvases().length) return
      this.size()
      if (this.state() === 'still') this.fill(win, false)
    })
  }

  private canvases(): HTMLCanvasElement[] {
    return [...this.host.querySelectorAll<HTMLCanvasElement>('canvas')]
  }

  // Ball size and bin height for this screen width. The bins are as tall as the fullest pile.
  private size(): { radius: number; width: number; height: number } {
    const canvases = this.canvases()
    const width = canvases[0]?.clientWidth ?? 0
    // Smaller balls on a narrow screen keep a big count from standing tall.
    const radius = width < 260 ? 2.5 : 3.5
    const totals = this.bins().map((bin) => bin.groups.reduce((sum, g) => sum + g.count, 0))
    const height = width ? levelHeight(Math.max(...totals), width, radius) + radius * 4 : 0
    for (const canvas of canvases) canvas.style.height = `${height}px`
    return { radius, width, height }
  }

  // Gravity flips, and every ball floats up and out of its bin.
  private rise(win: Window) {
    win.cancelAnimationFrame(this.frame)
    for (const pile of this.piles) pile.lift()
    let last = win.performance.now()
    let owed = 0
    const tick = (now: number) => {
      owed = Math.min(owed + ((now - last) / 1000) * STEPS, 8)
      last = now
      for (; owed >= 1; owed--) for (const pile of this.piles) pile.step()
      this.draw()
      if (this.piles.some((pile) => pile.balls.length)) this.frame = win.requestAnimationFrame(tick)
      else this.state.set('hold')
    }
    this.frame = win.requestAnimationFrame(tick)
  }

  // Pours every bin at once. live: animate it. Otherwise run it to rest and draw the end.
  private fill(win: Window, live: boolean) {
    win.cancelAnimationFrame(this.frame)
    const style = getComputedStyle(this.host)
    const colour = (who: string) =>
      style.getPropertyValue(who === 'me' ? '--mx-blue' : '--mx-lime').trim()
    const ring = style.getPropertyValue('--mx-black').trim()
    const ratio = win.devicePixelRatio || 1
    const { radius, width, height } = this.size()
    if (!width) return

    const runs = this.canvases().map((canvas, i) => {
      canvas.width = width * ratio
      canvas.height = height * ratio
      // Colours shuffled, then each ball given its moment, so the stream mixes like the real thing.
      const balls = this.bins()[i].groups.flatMap((g) => Array<string>(g.count).fill(g.who))
      const queue = balls
        .map((who) => ({ who, at: Math.round(pourAt(POUR, Math.random) * STEPS) }))
        .sort((a, b) => a.at - b.at)
      return { canvas, pile: new Pile(width, height, radius), queue, step: 0, still: 0 }
    })

    // One step of every bin. Returns true once all of them have come to rest.
    const advance = () => {
      let done = true
      for (const run of runs) {
        const { pile, queue } = run
        while (queue.length && queue[0].at <= run.step) {
          const { who } = queue.shift()!
          const x = radius + Math.random() * (width - radius * 2)
          pile.add(x, -radius, colour(who), (Math.random() - 0.5) * 0.3, Math.random() * 0.5)
        }
        run.step++
        run.still = pile.step() < RESTING ? run.still + 1 : 0
        if (queue.length || run.still < STEPS / 2) done = false
      }
      return done
    }
    this.piles = runs.map((run) => run.pile)
    const draw = (this.draw = () => {
      for (const { canvas, pile } of runs) {
        const ctx = canvas.getContext('2d')!
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
        ctx.clearRect(0, 0, width, height)
        for (const b of pile.balls) {
          ctx.beginPath()
          ctx.arc(b.x, b.y, radius + 0.75, 0, Math.PI * 2)
          ctx.fillStyle = ring
          ctx.fill()
          ctx.beginPath()
          ctx.arc(b.x, b.y, radius - 0.5, 0, Math.PI * 2)
          ctx.fillStyle = b.colour
          ctx.fill()
        }
      }
    })

    if (!live) {
      for (let i = 0; i < STEPS * 60 && !advance(); i++);
      draw()
      return
    }
    let last = win.performance.now()
    let owed = 0
    const tick = (now: number) => {
      // Steps keep real time, so the fall looks the same on any screen.
      owed = Math.min(owed + ((now - last) / 1000) * STEPS, 8)
      last = now
      let done = false
      for (; owed >= 1 && !done; owed--) done = advance()
      draw()
      if (!done) this.frame = win.requestAnimationFrame(tick)
    }
    this.frame = win.requestAnimationFrame(tick)
  }
}
