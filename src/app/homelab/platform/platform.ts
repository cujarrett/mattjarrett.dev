import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
  ElementRef,
} from '@angular/core'
import { RouterLink } from '@angular/router'
import { isPlatformBrowser } from '@angular/common'
import { PlatformStats, Stats } from '../stats'
import { Reveal } from '../../shared/reveal'
import { SandboxCta } from './sandbox-cta'
import { ResourceTree } from './resource-tree'
import { LaunchpadMark } from './launchpad-mark'

// Fast at first, then slowing into the final number.
function countUp(to: number, set: (n: number) => void) {
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return set(to)
  const ms = 1600
  const start = performance.now()
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / ms)
    set(Math.round(to * (1 - (1 - t) ** 4)))
    if (t < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

@Component({
  selector: 'app-platform',
  imports: [Reveal, ResourceTree, SandboxCta, LaunchpadMark, RouterLink],
  templateUrl: './platform.html',
  styleUrl: './platform.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Platform {
  private readonly stats = inject(Stats)
  private readonly platformId = inject(PLATFORM_ID)

  protected readonly data = signal<PlatformStats | null>(null)
  protected readonly failed = signal(false)

  // How long a real sandbox build took, until its slowest part was serving.
  protected readonly build = computed(() => {
    const steps = (this.data()?.workspaces?.build.steps ?? [])
      // An app counts from when it serves traffic, so its resource's own row is left out.
      .filter((s) => s.where === 'app' || (s.kind !== 'Api' && s.kind !== 'Spa'))
    if (!steps.length) return null
    return { seconds: Math.round(Math.max(...steps.map((s) => s.seconds))) }
  })

  // The number on screen. It counts up from zero the first time it scrolls into view.
  // Until the build time loads, or if it never does, it says "Under a minute.".
  protected readonly shown = signal<number | null>(null)
  private readonly count = viewChild<ElementRef<HTMLElement>>('count')
  private readonly seen = signal(false)

  constructor() {
    effect(() => {
      const to = this.build()?.seconds
      if (to !== undefined && this.seen()) countUp(to, (n) => this.shown.set(n))
    })
    afterNextRender(() => {
      const el = this.count()?.nativeElement
      if (!el || typeof IntersectionObserver === 'undefined') return this.seen.set(true)
      const io = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return
          io.disconnect()
          this.seen.set(true)
        },
        { threshold: 0.25 },
      )
      io.observe(el)
    })
    afterNextRender(async () => {
      if (!isPlatformBrowser(this.platformId)) return
      try {
        const { data } = await this.stats.platform()
        this.data.set(data)
      } catch {
        this.failed.set(true)
      }
    })
  }
}
