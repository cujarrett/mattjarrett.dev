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
import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common'
import { ClusterRange, ClusterStats, Stats } from '../stats'
import { LiveSource } from '../live-source'
import { daysSince, health, interval, last, stampOf, timeTicks } from '../charts'
import { Limits, Line, Trace } from './trace'

// A VM's cluster: its name up to the part that names its role.
// Talos and Cluster API both name VMs <cluster>-<role>-<n>.
export function clusterOf(vm: string): string {
  return vm.replace(/-(control-plane|controlplane|cp|worker|workers|md-\d+)(-.*)?$/, '')
}

function withLines<T extends { cpu: (number | null)[]; mem: (number | null)[] }>(row: T) {
  return {
    ...row,
    cpuLines: [{ values: row.cpu }] satisfies Line[],
    memLines: [{ values: row.mem }] satisfies Line[],
  }
}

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
  imports: [LiveSource, NgTemplateOutlet, Trace],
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
  // CPU and memory percent. Yellow from 90, where the cluster's memory alert fires. Red from 95.
  // A host sits near 88 when its VMs use all the memory they were given.
  protected readonly limits: Limits = { warn: 90, crit: 95 }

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
      pods: d.pods,
      apps: d.apps,
    }
  })

  private readonly machines = computed(() =>
    (this.data()?.perNode ?? []).map((n) => {
      // host: a physical box that runs the cluster's VMs.
      const role = { 'control-plane': 'Control', worker: 'Worker' }[n.role] ?? 'Host'
      return {
        name: n.name,
        host: role === 'Host',
        controlPlane: role === 'Control',
        pods: n.pods,
        // Installed memory comes in 8 GB sticks. Linux reports a little less than that.
        installed: `${Math.ceil(n.memoryBytes / 2 ** 33) * 8} GB RAM`,
        cpus: n.cores ? `${n.cores} CPUs` : 'runs the VMs',
        cores: n.cores ?? 0,
        memoryBytes: n.memoryBytes,
        cpu: n.cpu,
        mem: n.memory,
        temperatureC: n.temperatureC,
        temperature: n.temperature,
      }
    }),
  )

  protected readonly nodes = computed(() =>
    this.machines()
      .filter((n) => n.host)
      .map(withLines),
  )

  // One row per cluster, so more clusters add rows, not panels.
  // Its numbers blend its VMs, weighted by each VM's size.
  protected readonly clusters = computed(() => {
    const groups = new Map<string, ReturnType<typeof this.machines>>()
    for (const vm of this.machines().filter((n) => !n.host)) {
      const name = clusterOf(vm.name)
      groups.set(name, [...(groups.get(name) ?? []), vm])
    }
    return [...groups].map(([name, vms]) => {
      const planes = vms.filter((vm) => vm.controlPlane).length
      const workers = vms.length - planes
      // Linux reports a little less than each VM was given, so each VM rounds up to a whole GB.
      const memoryGB = vms.reduce((sum, vm) => sum + Math.ceil(vm.memoryBytes / 2 ** 30), 0)
      const cpus = vms.reduce((sum, vm) => sum + vm.cores, 0)
      return withLines({
        name,
        size: `${memoryGB} GB RAM, ${cpus} vCPUs`,
        shape: [
          planes && `${planes} control plane${planes === 1 ? '' : 's'}`,
          workers && `${workers} worker${workers === 1 ? '' : 's'}`,
        ]
          .filter(Boolean)
          .join(', '),
        pods: vms.reduce((sum, vm) => sum + (vm.pods ?? 0), 0),
        cpu: blend(vms.map((vm) => ({ values: vm.cpu, weight: vm.cores || 1 }))),
        mem: blend(vms.map((vm) => ({ values: vm.mem, weight: vm.memoryBytes }))),
      })
    })
  })

  protected readonly ticks = computed(() => timeTicks(this.data()?.timestamps ?? []))

  protected readonly stamp = computed(() => {
    const times = this.data()?.timestamps
    const i = this.cursor()
    if (!times || i === null || times[i] === undefined) return ''
    return stampOf(times[i], times[1] - times[0])
  })

  protected readonly details = computed(() => {
    const times = this.data()?.timestamps ?? []
    const source = 'from Prometheus on this rack'
    return [times.length < 2 ? source : `${source}, a point every ${interval(times[1] - times[0])}`]
  })

  // The number under the cursor, or the latest one when nothing is hovered.
  private at(values: (number | null)[]): number | null {
    const i = this.cursor()
    return i === null ? last(values) : (values[i] ?? null)
  }

  protected pct(values: (number | null)[]) {
    const v = this.at(values)
    if (v === null) return { text: '–', value: 0, health: 'good' as const }
    return {
      text: `${Math.round(v)}%`,
      value: v,
      health: health(v, this.limits.warn, this.limits.crit),
    }
  }

  // The temperature under the cursor, or the current one when nothing is hovered.
  protected degrees(n: { temperatureC: number | null; temperature: (number | null)[] }) {
    const i = this.cursor()
    const v = i === null ? n.temperatureC : (n.temperature[i] ?? null)
    if (v === null) return { text: '–', health: 'good' as const }
    return { text: `${v.toFixed(1)}°C`, health: health(v, 80, 90) }
  }

  // Every range is kept once loaded, so switching shows numbers at once.
  // at: when the API read the numbers. fetched: when this page last asked.
  private readonly byRange = new Map<
    ClusterRange,
    { data: ClusterStats; at: number; fetched: number }
  >()
  private readonly loading = new Set<ClusterRange>()

  constructor() {
    const destroyRef = inject(DestroyRef)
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
    const kept = this.byRange.get(range)
    if (kept) {
      this.data.set(kept.data)
      this.updatedAt.set(kept.at)
    }
    if (!kept || Date.now() - kept.fetched >= 60_000) this.load(range)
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
