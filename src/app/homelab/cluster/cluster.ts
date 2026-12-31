import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core'
import { DOCUMENT, isPlatformBrowser } from '@angular/common'
import { ClusterRange, ClusterStats, Stats } from '../stats'
import { LiveSource } from '../live-source'
import { daysSince, health, last, niceTicks, spanOf, stampOf, timeTicks } from '../charts'
import { Reveal } from '../../shared/reveal'
import { Trace } from './trace'

// A VM's cluster: its name up to the part that names its role.
// Talos and Cluster API both name VMs <cluster>-<role>-<n>.
export function clusterOf(vm: string): string {
  return vm.replace(/-(control-plane|controlplane|cp|worker|workers|md-\d+)(-.*)?$/, '')
}

// The same colors as the Homelab dashboard: lime machines, then one color per cluster.
const HOST = '#8fff00'
const CLUSTERS = ['#4a82ff', '#ff2ec4', '#19e0e6', '#f2f2ec']
const TEMPERATURE = '#ff7a00'

// Yellow from warn, red from crit, where the chart draws its limit line.
// Percent: 90 is where the cluster's memory alert fires. A host sits near 88 when its VMs use all
// the memory they were given.
const PERCENT = { warn: 90, crit: 95, show: (v: number) => `${Math.round(v)}%` }
const DEGREES = { warn: 80, crit: 90, show: (v: number) => `${v.toFixed(1)}°C` }
const PERCENT_AXIS = { span: { lo: 0, hi: 100 }, ticks: [0, 50, 100] }

// A weighted average at each sample. Gaps in one VM leave the others to carry it.
function blend(series: { values: (number | null)[]; weight: number }[]): (number | null)[] {
  const length = Math.max(0, ...series.map((s) => s.values.length))
  return Array.from({ length }, (_, i) => {
    let sum = 0
    let total = 0
    for (const s of series) {
      const v = s.values[i]
      if (v === null || v === undefined) continue
      sum += v * s.weight
      total += s.weight
    }
    return total ? sum / total : null
  })
}

@Component({
  selector: 'app-cluster',
  imports: [LiveSource, Reveal, Trace],
  templateUrl: './cluster.html',
  styleUrl: './cluster.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cluster {
  private readonly stats = inject(Stats)
  private readonly platformId = inject(PLATFORM_ID)
  private readonly document = inject(DOCUMENT)
  private readonly host = inject(ElementRef)

  protected readonly ranges: ClusterRange[] = ['1d', '7d', '30d']
  protected readonly range = signal<ClusterRange>('1d')
  protected readonly data = signal<ClusterStats | null>(null)
  protected readonly failed = signal(false)
  protected readonly updatedAt = signal<number | null>(null)
  private readonly now = signal(Date.now())
  // Sample index under the pointer, shared by every chart so they scrub together.
  protected readonly cursor = signal<number | null>(null)

  protected readonly summary = computed(() => {
    const d = this.data()
    if (!d) return null
    const today = new Date(this.now())
    // The streak counts clock hours for the first 24, then whole days.
    // With no outage on record, the streak is at least as long as the archive has watched.
    const streak = (last: string | null, hour?: number | null, watchedSince?: string | null) => {
      if (hour) {
        const hours = Math.max(0, Math.floor((this.now() / 1000 - hour) / 3600))
        if (hours < 24) return { value: `${hours}`, unit: hours === 1 ? 'hour' : 'hours' }
      }
      const date = last ?? watchedSince
      if (!date) return { value: '–', unit: 'days' }
      const days = daysSince(date, today)
      return { value: last ? `${days}` : `${days}+`, unit: days === 1 ? 'day' : 'days' }
    }
    return {
      // Already truncated by the API, so a month never rounds up.
      availability: d.availability30d === null ? '–' : `${d.availability30d.toFixed(4)}%`,
      power: streak(d.lastPowerOutage, d.powerOutageHour, d.powerWatchedSince),
      internet: streak(d.lastInternetOutage, d.internetOutageHour, d.internetWatchedSince),
      apps: d.apps,
    }
  })

  private readonly machines = computed(() =>
    (this.data()?.perNode ?? []).map((n) => {
      const host = n.role !== 'control-plane' && n.role !== 'worker'
      // Linux reports a little less memory than a machine has. A physical one comes in 8 GB sticks,
      // and a VM is given whole gigabytes.
      const stick = host ? 8 : 1
      const memory = Math.ceil(n.memoryBytes / 2 ** 30 / stick) * stick
      const cpus = n.cores ? `, ${n.cores} ${host ? 'CPUs' : 'vCPUs'}` : ''
      return { ...n, host, size: `${memory} GB RAM${cpus}` }
    }),
  )

  protected readonly hosts = computed(() => this.machines().filter((n) => n.host))

  protected readonly vms = computed(() => {
    const vms = this.machines()
      .filter((n) => !n.host)
      .map((n) => ({ ...n, cluster: clusterOf(n.name) }))
    const clusters = [...new Set(vms.map((vm) => vm.cluster))]
    return vms.map((vm) => ({
      ...vm,
      // Numbered only when the cluster has more than one of them.
      label: vm.name
        .slice(vm.cluster.length + 1)
        .replace(
          vms.filter((v) => v.cluster === vm.cluster && v.role === vm.role).length > 1
            ? ''
            : /-\d+$/,
          '',
        )
        .replaceAll('-', ' '),
      color: CLUSTERS[clusters.indexOf(vm.cluster) % CLUSTERS.length],
      squares: Array.from({ length: vm.pods ?? 0 }),
    }))
  })

  // One line per cluster. It blends the cluster's VMs, weighted by each VM's size.
  private readonly clusters = computed(() => {
    const vms = this.vms()
    return [...new Set(vms.map((vm) => vm.cluster))].map((name) => {
      const own = vms.filter((vm) => vm.cluster === name)
      return {
        name,
        color: own[0].color,
        cpu: blend(own.map((vm) => ({ values: vm.cpu, weight: vm.cores || 1 }))),
        memory: blend(own.map((vm) => ({ values: vm.memory, weight: vm.memoryBytes }))),
      }
    })
  })

  protected readonly charts = computed(() => {
    const hosts = this.hosts().map((h) => ({ ...h, color: HOST }))
    const used = [...hosts, ...this.clusters()]
    const line = (
      { name, color }: { name: string; color: string },
      values: (number | null)[],
      scale: typeof PERCENT,
    ) => ({ name, color, values, now: this.reading(values, scale) })
    const { lo, hi } = spanOf(...hosts.map((h) => h.temperature))
    return [
      {
        title: 'CPU',
        lines: used.map((u) => line(u, u.cpu, PERCENT)),
        axis: PERCENT_AXIS,
        crit: PERCENT.crit,
      },
      {
        title: 'Memory',
        lines: used.map((u) => line(u, u.memory, PERCENT)),
        axis: PERCENT_AXIS,
        crit: PERCENT.crit,
      },
      {
        title: 'CPU temperature',
        lines: hosts.map((h) => line({ ...h, color: TEMPERATURE }, h.temperature, DEGREES)),
        axis: niceTicks(lo, hi),
        crit: DEGREES.crit,
      },
    ]
  })

  protected readonly ticks = computed(() => timeTicks(this.data()?.timestamps ?? []))

  protected readonly stamp = computed(() => {
    const times = this.data()?.timestamps
    const i = this.cursor()
    if (!times || i === null || times[i] === undefined) return ''
    return stampOf(times[i], times[1] - times[0])
  })

  // The number under the cursor, or the latest one when nothing is hovered.
  private reading(values: (number | null)[], { warn, crit, show }: typeof PERCENT) {
    const i = this.cursor()
    const v = i === null ? last(values) : (values[i] ?? null)
    if (v === null) return { text: '–', health: 'good' as const }
    return { text: show(v), health: health(v, warn, crit) }
  }

  // Every range is kept once loaded, so switching shows numbers at once.
  private readonly byRange = this.stats.clusterKept
  private readonly loading = new Set<ClusterRange>()

  constructor() {
    const destroyRef = inject(DestroyRef)
    this.showKept(this.range())
    afterNextRender(async () => {
      if (!isPlatformBrowser(this.platformId)) return
      await this.load('1d')
      this.prefetchWhenSeen()
      const ticker = setInterval(() => {
        this.now.set(Date.now())
        const fetched = this.byRange.get(this.range())?.fetched ?? 0
        // Refresh once a minute, and only while someone can see the page.
        if (this.now() - fetched >= 60_000 && this.document.visibilityState === 'visible')
          this.load(this.range())
      }, 1000)
      destroyRef.onDestroy(() => clearInterval(ticker))
    })
  }

  // Fetched once the section is on screen, before anyone clicks.
  // Visitors who never scroll this far cost no extra Prometheus queries.
  private prefetchWhenSeen() {
    const host: HTMLElement = this.host.nativeElement
    const win = host.ownerDocument.defaultView
    if (!win || !('IntersectionObserver' in win)) return
    const observer = new IntersectionObserver(async (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      observer.disconnect()
      await this.load('7d')
      await this.load('30d')
    })
    observer.observe(host)
  }

  protected setRange(range: ClusterRange) {
    this.range.set(range)
    this.cursor.set(null)
    const kept = this.showKept(range)
    if (!kept || Date.now() - kept.fetched >= 60_000) this.load(range)
  }

  private showKept(range: ClusterRange) {
    const kept = this.byRange.get(range)
    if (kept) {
      this.data.set(kept.data)
      this.updatedAt.set(kept.at)
    }
    return kept
  }

  private async load(range: ClusterRange) {
    if (this.loading.has(range)) return
    this.loading.add(range)
    try {
      const { data, at } = await this.stats.cluster(range)
      this.byRange.set(range, { data, at, fetched: Date.now() })
      if (range !== this.range()) return
      this.data.set(data)
      this.failed.set(false)
      this.updatedAt.set(at)
    } catch {
      if (range === this.range()) this.failed.set(true)
    } finally {
      this.loading.delete(range)
    }
  }
}
