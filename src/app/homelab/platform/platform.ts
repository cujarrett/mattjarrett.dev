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
import { KINDS, PARTS } from './parts'

type Scene = 'gap' | 'ask' | 'yours'

// The scenes in order, and how long each stays up. After the last it goes round again.
// The ask scene plays a real build in its first BUILD_MS.
const SCENES: [Scene, number][] = [
  ['gap', 3600],
  ['ask', 5400],
  ['yours', 9000],
]
const BUILD_MS = 3400
// How long the finished map takes to fade before the story starts over. The same time is in the CSS.
const LEAVE_MS = 300
// The finished map stays this long at first, so nothing changes while the reader scrolls to it.
const FIRST_HOLD_MS = 1500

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
  protected readonly kinds = KINDS
  protected readonly connected = computed(() => Math.max(...this.parts().map((p) => p.at)))

  protected readonly lines = computed(() => ({
    gap: { word: 'Nobody needs a Deployment.', count: 0, how: 'They need an app.' },
    ask: {
      word: 'Ask for an app.',
      count: this.seconds(),
      how: this.seconds()
        ? 'seconds later, it has everything it needs.'
        : 'Get everything it needs.',
    },
    yours: {
      word: 'Deploy to my homelab.',
      count: 0,
      how: 'No ticket. No waiting. Security built in.',
    },
  }))
  protected readonly story = computed(() =>
    Object.values(this.lines())
      .map((l) => [l.word, l.count || '', l.how].filter(Boolean).join(' '))
      .join(' '),
  )

  // It starts on the last scene, so the page is complete without motion.
  protected readonly scene = signal<Scene>('yours')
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
        const ticks = Math.min(total, 40)
        for (let i = 0; i <= ticks && total; i++)
          later(() => this.shown.set(Math.round((i / ticks) * total)), (i / ticks) * BUILD_MS)
        next(ms)
      }
      // at() takes the -1 before the first scene as the last one, which is the scene on screen then.
      const current = () => SCENES.at(this.turn % SCENES.length)!
      const next = (ms: number) => {
        if (current()[0] === 'yours') later(() => this.leaving.set(true), ms - LEAVE_MS)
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
        // The words read well without the numbers.
      }
    })
  }
}
