import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core'
import { RouterLink } from '@angular/router'
import { Reveal } from '../../shared/reveal'
import { PlatformStats, Stats } from '../stats'
import { SandboxCta } from './sandbox-cta'
import { LaunchpadMark } from './launchpad-mark'
import { PARTS } from './parts'

type Scene = 'speed' | 'same' | 'safe' | 'live'

// The scenes in order, and how long each stays up. After the last it goes round again.
// The speed scene plays a real build in its first BUILD_MS.
const SCENES: [Scene, number][] = [
  ['speed', 5000],
  ['same', 3800],
  ['safe', 3600],
  ['live', 9000],
]
const BUILD_MS = 3400
const BURST_MS = 1200
// How long the finished map takes to fade before the next build. The same time is in the CSS.
const LEAVE_MS = 300
// The finished map stays this long at first, so nothing changes while the reader scrolls to it.
const FIRST_HOLD_MS = 1500
// Turning each box by this angle packs them evenly, like the seeds of a sunflower.
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

@Component({
  selector: 'app-platform',
  imports: [SandboxCta, LaunchpadMark, RouterLink, Reveal],
  templateUrl: './platform.html',
  styleUrl: './platform.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Platform {
  private readonly stats = inject(Stats)

  private readonly workspaces = signal<PlatformStats['workspaces']>(null)

  // The parts of a typical real build, each with the second it was ready.
  private readonly build = computed(() =>
    PARTS.flatMap((part) => {
      const step = this.workspaces()?.build.steps.find(
        // An app counts from when it serves traffic, so its resource's own row is left out.
        (s) => s.kind === part.kind && (s.where === 'app') === !part.data,
      )
      return step ? [{ ...part, seconds: step.seconds }] : []
    }),
  )
  private readonly seconds = computed(() =>
    Math.round(Math.max(0, ...this.build().map((p) => p.seconds))),
  )
  // Until the numbers load, the map shows every part and nothing moves.
  protected readonly parts = computed(() => {
    const parts = this.build().length
      ? this.build().map((p) => ({ ...p, at: (p.seconds / (this.seconds() || 1)) * BUILD_MS }))
      : PARTS.map((p) => ({ ...p, at: 0 }))
    return parts.map((p) => ({ ...p, from: parts.find((f) => f.kind === p.from) }))
  })
  protected readonly connected = computed(() => Math.max(...this.parts().map((p) => p.at)))

  // One box for each demo the platform has built, swirling out from the middle.
  protected readonly boxes = computed(() => {
    const count = this.workspaces()?.count ?? 0
    const gap = 225 / Math.sqrt(count)
    return Array.from({ length: count }, (_, i) => ({
      x: gap * Math.sqrt(i + 0.5) * Math.cos(i * GOLDEN_ANGLE),
      y: gap * Math.sqrt(i + 0.5) * Math.sin(i * GOLDEN_ANGLE),
      size: gap * 1.1,
      at: (i / count) * BURST_MS,
    }))
  })

  protected readonly lines = computed(() => ({
    speed: {
      word: 'Speed.',
      count: this.seconds(),
      how: 'seconds from click to live.',
    },
    same: {
      word: 'Proven.',
      count: this.boxes().length,
      how: 'demos and counting.',
    },
    safe: {
      word: 'Security.',
      count: 0,
      how: 'Encrypted traffic. No cloud keys.',
    },
    live: {
      word: 'Live.',
      count: 0,
      how: `${this.seconds() ? this.seconds() + ' seconds' : 'Under a minute'} after you click.`,
    },
  }))
  protected readonly story = computed(() =>
    Object.values(this.lines())
      .filter((l) => this.seconds() || l.word !== 'Speed.')
      .filter((l) => this.boxes().length || l.word !== 'Proven.')
      .map((l) => [l.word, l.count || '', l.how].filter(Boolean).join(' '))
      .join(' '),
  )

  // It starts on the last scene, so the page is complete without motion.
  protected readonly scene = signal<Scene>('live')
  protected readonly leaving = signal(false)
  // The number on screen, while it counts up.
  protected readonly shown = signal(0)

  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage')
  private readonly seen = signal(false)
  // Scenes played so far, counting from 0. -1 until it first scrolls into view.
  private turn = -1

  constructor() {
    const destroyRef = inject(DestroyRef)
    // Turns through the scenes while on screen, and picks up where it left off after a scroll away.
    // Without real numbers it stays still.
    effect((onCleanup) => {
      if (!this.seen() || !this.seconds()) return
      const lines = this.lines()
      let timers: ReturnType<typeof setTimeout>[] = []
      const later = (run: () => void, ms: number) => timers.push(setTimeout(run, ms))
      const play = (turn: number) => {
        this.turn = turn
        timers = []
        const [scene, ms] = SCENES[turn % SCENES.length]
        this.scene.set(scene)
        this.leaving.set(false)
        const total = lines[scene].count
        const span = scene === 'speed' ? BUILD_MS : BURST_MS
        const ticks = Math.min(total, 40)
        for (let i = 0; i <= ticks && total; i++)
          later(() => this.shown.set(Math.round((i / ticks) * total)), (i / ticks) * span)
        next(ms)
      }
      // at() takes the -1 before the first scene as the last one, which is the scene on screen then.
      const current = () => SCENES.at(this.turn % SCENES.length)!
      const next = (ms: number) => {
        if (current()[0] === 'live') later(() => this.leaving.set(true), ms - LEAVE_MS)
        later(() => play(this.turn + 1), ms)
      }
      next(this.turn < 0 ? FIRST_HOLD_MS : current()[1])
      onCleanup(() => {
        timers.forEach(clearTimeout)
        this.leaving.set(false)
        // A count cut short by the scroll lands on its real number.
        this.shown.set(lines[current()[0]].count)
      })
    })
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined' || !window.matchMedia) return
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const io = new IntersectionObserver(([e]) => this.seen.set(e.isIntersecting), {
        threshold: 0.4,
      })
      io.observe(this.stage().nativeElement)
      destroyRef.onDestroy(() => io.disconnect())
    })
    afterNextRender(async () => {
      try {
        this.workspaces.set((await this.stats.platform()).data.workspaces)
      } catch {
        // The last scene keeps "Under a minute".
      }
    })
  }
}
