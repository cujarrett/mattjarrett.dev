import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core'
import { NgOptimizedImage, isPlatformBrowser } from '@angular/common'
import { RouterLink } from '@angular/router'
import { PostShell } from '../../shared/post-shell'
import { AutomergeStats, Stats } from '../../../homelab/stats'
import { PolicyFlow } from './policy-flow'
import { BallBins, Bin } from './ball-bins'
import { SpeedChart } from './speed-chart'
import { speed } from './speed'
import { liveSentence } from './sentence'

@Component({
  selector: 'app-automerge',
  imports: [PostShell, RouterLink, NgOptimizedImage, PolicyFlow, BallBins, SpeedChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './automerge.html',
  styleUrl: './automerge.css',
})
export class Automerge {
  private readonly stats = inject(Stats)
  private readonly platformId = inject(PLATFORM_ID)

  // Typical time to merge, before and now. Needs the per-merge rows, which an older homelab-stats lacks.
  protected readonly fast = computed(() => {
    const data = this.live()?.data
    return data ? speed(data) : null
  })
  // Every merge since automerge went on, once the live numbers arrive.
  protected readonly since = computed<Bin[]>(() => {
    const data = this.live()?.data
    if (!data) return []
    return [
      // By hand on the left and automerge on the right, as in every chart in this post.
      {
        label: 'By hand',
        groups: [{ who: 'me', count: data.byHand, label: 'reviewed and merged' }],
      },
      {
        label: 'Automerge',
        groups: [{ who: 'renovate', count: data.automatic, label: 'auto reviewed and merged' }],
      },
    ]
  })

  // Null until the live numbers arrive. The sentence and chart stay out until then.
  protected readonly live = signal<{ data: AutomergeStats; now: number } | null>(null)
  protected readonly sentence = computed(() => {
    const live = this.live()
    return live ? liveSentence(live.data, live.now) : ''
  })

  constructor() {
    afterNextRender(async () => {
      if (!isPlatformBrowser(this.platformId)) return
      try {
        const { data } = await this.stats.automerge()
        this.live.set({ data, now: Date.now() })
      } catch {
        // The post reads complete without the live numbers.
      }
    })
  }
}
