import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core'
import { Stop, Update, explain, route } from './policy'
import { Layout, chart, pathD, pointAt, tagLift, track } from './flow'

interface Scene {
  // Short name, shown on the label that rides the line.
  kind: string
  pkg: string
  from: string
  // The new version in three parts. The middle one is the part that changed.
  to: [string, string, string]
  // What sets this update apart, when the version alone does not say.
  flag?: string
  update: Update
}

const most = (kind: Update['kind']): Update => ({ kind, pkg: 'most', ciGreen: true })

// The order tells the story: the common case merges, then each way an update is held back.
const SCENES: Scene[] = [
  { kind: 'Patch', pkg: 'foo', from: '1.2.3', to: ['1.2.', '4', ''], update: most('patch') },
  { kind: 'Major', pkg: 'foo', from: '1.2.3', to: ['', '2', '.0.0'], update: most('major') },
  {
    kind: 'Deny list',
    pkg: 'adguardhome',
    from: '0.107.5',
    to: ['0.107.', '6', ''],
    flag: 'on the deny list',
    update: { kind: 'patch', pkg: 'blocked', ciGreen: true },
  },
  {
    kind: 'CI fails',
    pkg: 'foo',
    from: '1.2.3',
    to: ['1.2.', '4', ''],
    flag: 'breaks the tests',
    update: { kind: 'patch', pkg: 'most', ciGreen: false },
  },
  {
    kind: 'Security fix',
    pkg: 'foo',
    from: '1.2.3',
    to: ['1.2.', '4', ''],
    flag: 'fixes a known hole',
    update: most('security'),
  },
  {
    kind: 'On hold',
    pkg: 'typescript',
    from: '6.0.3',
    to: ['', '7', '.0.0'],
    flag: 'waits for Angular',
    update: { kind: 'major', pkg: 'capped', ciGreen: true },
  },
]

const VERDICTS: Partial<Record<Stop, string>> = {
  merge: 'Automerged',
  review: 'Held for a human',
  open: 'Held for a human',
  closed: 'Never opened',
}

const CHARTS = [chart('wide'), chart('tall')]
// Drawing units a millisecond. The tall chart is drawn larger, so it moves slower.
const SPEED: Record<Layout, number> = { wide: 0.13, tall: 0.09 }
// Time to read what the update is before it sets off.
const INTRO_MS = 1800
// The first update moves almost at once, so readers see motion before they scroll past.
const FIRST_INTRO_MS = 400
const HOLD_MS = 3200
// The CSS swaps the wide chart for the tall one at this width.
const TALL = '(max-width: 820px)'

// A flow chart that plays itself: one update after another rides the line to where it ends up.
@Component({
  selector: 'app-policy-flow',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './policy-flow.html',
  styleUrl: './policy-flow.css',
})
export class PolicyFlow {
  protected readonly count = SCENES.length
  protected readonly index = signal(0)
  // False on the prerendered page and with reduced motion, where the chart stands still.
  protected readonly live = signal(false)
  // The prerendered page shows the first update already at its end.
  protected readonly done = signal(true)
  private readonly reached = signal(Infinity)

  protected readonly scene = computed(() => SCENES[this.index()])
  private readonly route = computed(() => route(this.scene().update))
  protected readonly lit = computed(() => new Set(this.route().slice(0, this.reached())))
  protected readonly end = computed(() => (this.done() ? this.route().at(-1) : undefined))
  protected readonly tone = computed(() => (this.end() === 'merge' ? 'good' : 'bad'))
  protected readonly verdict = computed(() => VERDICTS[this.end() ?? 'release'] ?? '')
  protected readonly summary = computed(() => explain(this.scene().update))
  protected readonly tagWidth = computed(() => 26 + this.scene().kind.length * 8.6)
  protected readonly views = computed(() =>
    CHARTS.map((c) => ({ ...c, trail: pathD(track(this.route(), c.layout).points) })),
  )

  private readonly host: HTMLElement = inject(ElementRef).nativeElement
  private win: Window | null = null
  private frame = 0
  private timer: ReturnType<typeof setTimeout> | undefined
  private running = false

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const win = this.host.ownerDocument.defaultView
      if (!win || !('IntersectionObserver' in win)) return
      if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      this.win = win
      // It plays only while on screen, so it never runs unwatched.
      const observer = new IntersectionObserver(
        ([entry]) => (entry.isIntersecting ? this.start() : this.stop()),
        // Starts as its top edge comes up the screen, before the reader reaches it.
        { rootMargin: '0px 0px -15% 0px' },
      )
      observer.observe(this.host)
      destroyRef.onDestroy(() => {
        observer.disconnect()
        this.stop()
      })
    })
  }

  private start() {
    if (this.running) return
    this.running = true
    // Coming back on screen moves on to the next update.
    this.play(this.live() ? (this.index() + 1) % SCENES.length : 0)
    this.live.set(true)
  }

  private stop() {
    this.running = false
    this.win?.cancelAnimationFrame(this.frame)
    clearTimeout(this.timer)
  }

  private play(index: number) {
    const win = this.win
    if (!win) return
    this.index.set(index)
    this.done.set(false)
    this.reached.set(1)

    const layout: Layout = win.matchMedia(TALL).matches ? 'tall' : 'wide'
    const line = track(this.route(), layout)
    const svg = this.host.querySelector(`svg.${layout}`)
    const tag = svg?.querySelector<SVGElement>('.tag')
    const trail = svg?.querySelector<SVGElement>('.trail')
    if (!svg || !tag || !trail) return
    const width = CHARTS.find((c) => c.layout === layout)!.width
    const half = this.tagWidth() / 2 + 2
    const lift = tagLift(layout)
    const duration = line.total / SPEED[layout]
    const began = win.performance.now() + (this.live() ? INTRO_MS : FIRST_INTRO_MS)
    trail.style.strokeDasharray = `${line.total}`

    // These move every frame, so they are written straight to the page.
    const step = (now: number) => {
      const share = Math.min(Math.max((now - began) / duration, 0), 1)
      const eased = (1 - Math.cos(share * Math.PI)) / 2
      const { x, y } = pointAt(line, eased)
      // wide: the label rides above the line and stays inside the drawing.
      // tall: a pointer in the left margin, clear of the box labels.
      tag.setAttribute(
        'transform',
        layout === 'wide'
          ? `translate(${Math.min(Math.max(x, half), width - half)} ${y - lift})`
          : `translate(12 ${y}) rotate(-90) scale(1.4)`,
      )
      trail.style.strokeDashoffset = `${line.total * (1 - eased)}`
      const reached = Math.max(line.reach.filter((mark) => mark.at <= eased + 0.001).length, 1)
      if (reached !== this.reached()) this.reached.set(reached)
      if (share < 1) {
        this.frame = win.requestAnimationFrame(step)
        return
      }
      this.done.set(true)
      this.timer = setTimeout(() => this.play((index + 1) % SCENES.length), HOLD_MS)
    }
    this.frame = win.requestAnimationFrame(step)
  }
}
