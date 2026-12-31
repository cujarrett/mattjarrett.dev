import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { AutomergeStats, ClusterStats, PlatformStats, Stats } from './stats'
import { Cluster } from './cluster/cluster'
import { Platform } from './platform/platform'
import { phone, wide } from './platform/tree'
import { Homelab } from './homelab'

const cluster: ClusterStats = {
  range: '1d',
  availability30d: 99.9918,
  lastPowerOutage: '2026-09-19',
  lastInternetOutage: null,
  internetWatchedSince: '2026-07-20',
  nodes: { ready: 4, total: 4, cores: 16, memoryBytes: 42_366_386_176 },
  pods: 145,
  apps: { synced: 45, total: 45 },
  timestamps: [1, 2],
  podSeries: [144, 145],
  perNode: [
    {
      name: 'node-1',
      role: 'host',
      memoryBytes: 17_002_577_920,
      temperatureC: 44.1,
      temperature: [40, 44.1],
      cpu: [20, 90],
      memory: [57, 58],
    },
  ],
  network: { in: [1, 1_300_000], out: [1, 1_400_000] },
  disk: { read: [null, 304_000], write: [1, 1_500_000] },
}

const platform: PlatformStats = {
  workspaces: {
    count: 30,
    build: {
      totalSeconds: 41,
      steps: [
        { name: 'Cache', where: 'pi', seconds: 0 },
        { name: 'API running', where: 'app', seconds: 41 },
      ],
    },
  },
}

const automerge: AutomergeStats = {
  since: '2026-09-06',
  automatic: 311,
  byHand: 33,
  updated: '2026-10-18T17:16:51Z',
  days: [
    { date: '2026-09-05', automatic: 0, byHand: 9 },
    { date: '2026-09-06', automatic: 10, byHand: 12 },
  ],
}

const fakeStats = {
  cluster: () => Promise.resolve({ data: cluster, at: Date.now() }),
  platform: () => Promise.resolve({ data: platform, at: Date.now() }),
  automerge: () => Promise.resolve({ data: automerge, at: Date.now() }),
}

async function mount<T>(component: new () => T) {
  await TestBed.configureTestingModule({
    imports: [component],
    providers: [provideRouter([]), { provide: Stats, useValue: fakeStats }],
  }).compileComponents()
  const fixture = TestBed.createComponent(component)
  fixture.detectChanges()
  await fixture.whenStable()
  await new Promise((resolve) => setTimeout(resolve))
  fixture.detectChanges()
  return fixture
}

async function render<T>(component: new () => T) {
  return (await mount(component)).nativeElement as HTMLElement
}

// Puts boxes where a test says, since happy-dom has no layout. Elements not listed sit at 0.
function placeBoxes(boxes: Record<string, { top?: number; left?: number; width?: number }>) {
  return vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: Element,
  ) {
    const name = Object.keys(boxes).find((cls) => this.classList.contains(cls))
    const { top = 0, left = 0, width = 0 } = name ? boxes[name] : {}
    return { top, left, width, height: 400, bottom: top + 400, right: left + width } as DOMRect
  })
}

describe('Homelab', () => {
  it('renders the section with the cluster in it', async () => {
    const el = await render(Homelab)
    expect(el.querySelector('#homelab h1')?.textContent).toContain('My Kubernetes Homelab')
    expect(el.querySelector('app-cluster')).toBeTruthy()
  })
})

describe('Cluster', () => {
  it('shows availability to four places and the outage streaks', async () => {
    const el = await render(Cluster)
    const values = [...el.querySelectorAll('.stat .value')].map((v) => v.textContent?.trim())
    expect(values[0]).toBe('99.9918%')
    // No internet outage on record, so the count starts when the archive did.
    expect(values[2]).toMatch(/^\d+\+days$/)
    expect(values[1]).toMatch(/^\d+days?$/)
  })

  it('counts hours for the first day after an outage, then days', async () => {
    const hoursAgo = (n: number) => Math.floor(Date.now() / 1000) - n * 3600
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const spy = vi.spyOn(fakeStats, 'cluster').mockResolvedValue({
      data: {
        ...cluster,
        lastPowerOutage: yesterday.toLocaleDateString('en-CA'),
        powerOutageHour: hoursAgo(24),
        lastInternetOutage: new Date().toLocaleDateString('en-CA'),
        internetOutageHour: hoursAgo(5),
      },
      at: Date.now(),
    })
    const el = await render(Cluster)
    spy.mockRestore()
    const values = [...el.querySelectorAll('.stat .value')].map((v) => v.textContent?.trim())
    expect(values[1]).toBe('1day')
    expect(values[2]).toBe('5hours')
  })

  it('colours a busy node yellow at 90%', async () => {
    const el = await render(Cluster)
    expect(el.querySelector('.metric .v')?.className).toContain('warn')
  })

  it('shows one row per cluster, with its size, control planes and workers', async () => {
    const vm = (name: string, role: string, pods: number) => ({
      ...cluster.perNode[0],
      name,
      role,
      pods,
      cores: 4,
    })
    const perNode = [
      vm('prod-a-worker-1', 'worker', 61),
      vm('prod-a-control-plane-1', 'control-plane', 8),
      vm('prod-a-worker-2', 'worker', 50),
      vm('fleet-hub-control-plane-1', 'control-plane', 12),
    ]
    const spy = vi
      .spyOn(fakeStats, 'cluster')
      .mockResolvedValue({ data: { ...cluster, perNode }, at: Date.now() })
    const el = await render(Cluster)
    spy.mockRestore()
    const rows = [
      ...el.querySelectorAll('.side .nodes')[1].querySelectorAll('.row:not(.head):not(.axis)'),
    ]
    expect(rows.map((r) => r.querySelector('b')?.textContent)).toEqual(['prod-a', 'fleet-hub'])
    expect(rows[0].textContent).toContain('48 GB RAM, 12 vCPUs')
    expect(rows[0].textContent).toContain('1 control plane, 2 workers')
    expect(rows[0].querySelector('.temp')?.textContent).toBe('119')
  })

  it('says how often a point is taken', async () => {
    const el = await render(Cluster)
    expect(el.textContent).toContain('a point every')
  })

  it('shows the number under the pointer, and the latest again once it leaves', async () => {
    const spy = placeBoxes({ area: { left: 0, width: 100 } })
    const fixture = await mount(Cluster)
    const el = fixture.nativeElement as HTMLElement
    const value = () => el.querySelector('.metric .v')?.textContent
    expect(value()).toBe('90%')

    const plot = el.querySelector('.metric .area') as HTMLElement
    plot.dispatchEvent(new MouseEvent('pointermove', { clientX: 0, bubbles: true }))
    fixture.detectChanges()
    expect(value()).toBe('20%')
    expect(el.querySelector('.metric .v')?.className).toContain('good')
    expect(el.querySelector('.temp')?.textContent).toBe('40.0°C')

    plot.dispatchEvent(new MouseEvent('pointerleave'))
    fixture.detectChanges()
    expect(value()).toBe('90%')
    expect(el.querySelector('.temp')?.textContent).toBe('44.1°C')
    spy.mockRestore()
  })
})

describe('Platform', () => {
  it('counts up to the build time, then says it is secure and connected', async () => {
    // happy-dom never reports the number on screen, so it counts up at once.
    vi.stubGlobal('IntersectionObserver', undefined)
    const fixture = await mount(Platform)
    vi.unstubAllGlobals()
    const el = fixture.nativeElement as HTMLElement
    await vi.waitFor(
      () => {
        fixture.detectChanges()
        expect(el.textContent).toMatch(/41\s*seconds\s*From request to running/)
      },
      { timeout: 3000 },
    )
    const text = el.textContent
    expect(text).toContain('Locked down.')
    expect(text).toContain('All connected.')
  })

  it('draws a line to everything made, and one back to the API from each thing it uses', () => {
    for (const { boxes, lines } of [wide(), phone()])
      expect(lines.length).toBe(boxes.filter((b) => b.kind !== 'ask').length + 5)
  })
})
