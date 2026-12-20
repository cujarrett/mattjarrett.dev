import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core'
import { isPlatformBrowser } from '@angular/common'
import { PlatformStats } from '../../../homelab/stats'
import { race } from './build'

const PLACES: Record<string, string> = {
  pi: 'in the cluster',
  aws: 'in AWS',
  entra: 'in Entra',
  app: 'app serving traffic',
}

// The sandbox build replayed: every step starts together and stops at its own time.
// Takes no space until the numbers arrive, so a failed fetch leaves no gap.
@Component({
  selector: 'app-build-race',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './build-race.html',
  styleUrl: './build-race.css',
  host: { '[style.display]': 'build() ? null : "none"' },
})
export class BuildRace {
  readonly stats = input<PlatformStats | null>(null)

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly platformId = inject(PLATFORM_ID)

  protected readonly go = signal(false)
  protected readonly build = computed(() => race(this.stats()?.workspaces ?? null))
  protected readonly places = computed(() => {
    const used = new Set<string>(this.build()?.steps.map((step) => step.where))
    return Object.entries(PLACES)
      .filter(([where]) => used.has(where))
      .map(([where, label]) => ({ where, label }))
  })
  protected readonly summary = computed(() =>
    (this.build()?.steps ?? [])
      .map((step) => `${step.name} ${PLACES[step.where]}, ${step.label}`)
      .join('. '),
  )

  constructor() {
    const destroyRef = inject(DestroyRef)
    let check = () => undefined as void
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) return
      const el = this.host.nativeElement
      const win = el.ownerDocument.defaultView
      if (!win) return
      // Scrolling down to the chart runs the bars. Scrolling back up rewinds them.
      // The two lines sit apart, so a small scroll near one of them cannot flicker.
      check = () => {
        const box = el.getBoundingClientRect()
        if (!box.height) return
        const middle = (box.top + box.bottom) / 2 / win.innerHeight
        if (middle < 0.75 && box.bottom > 0) this.go.set(true)
        else if (middle > 0.9) this.go.set(false)
      }
      win.addEventListener('scroll', check, { passive: true })
      check()
      destroyRef.onDestroy(() => win.removeEventListener('scroll', check))
    })
    // The chart has no size until its numbers arrive, so look again once they do.
    effect(() => {
      if (this.build()) setTimeout(check)
    })
  }
}
