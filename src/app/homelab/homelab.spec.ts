import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { AutomergeStats, ClusterStats, PlatformStats, Stats } from './stats'
import { Cluster } from './cluster/cluster'
import { Platform } from './platform/platform'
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
  running: {
    total: 31,
    byType: [
      { type: 'Api', count: 10 },
      { type: 'GraphApi', count: 4 },
    ],
  },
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
    expect(el.querySelector('#homelab h1')?.textContent).toContain(
      'My Bookshelf Kubernetes Homelab',
    )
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

  it('colours a busy node by the dashboard thresholds', async () => {
    const el = await render(Cluster)
    expect(el.querySelector('.metric .v')?.className).toContain('crit')
    expect(el.textContent).toContain('16 GB, 7 GB free')
  })

  it("lists the cluster's own nodes under the cluster's name, with their pods", async () => {
    const vm = (name: string, pods: number) => ({
      ...cluster.perNode[0],
      name,
      role: 'worker',
      pods,
    })
    const perNode = [
      vm('prod-a-control-plane-1', 8),
      vm('prod-a-worker-1', 61),
      vm('prod-a-worker-2', 50),
    ]
    const spy = vi
      .spyOn(fakeStats, 'cluster')
      .mockResolvedValue({ data: { ...cluster, perNode }, at: Date.now() })
    const el = await render(Cluster)
    spy.mockRestore()
    const text = [...el.querySelectorAll('.nodes')].at(-1)?.textContent
    expect(text).toContain('prod-a')
    expect(text).toContain('control plane')
    expect(text).toContain('worker 1')
    expect(text).toContain('61')
    expect(text).not.toContain('Worker, ')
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
  it('shows the running total, one big number only and each step sized for the replay', async () => {
    const el = await render(Platform)
    expect(el.querySelector('.big b')?.textContent).toBe('31')
    expect(el.textContent).toContain('GraphQL services')
    expect(el.textContent).toContain('SQL databases')
    expect(el.querySelectorAll('.big b').length).toBe(1)
    expect(el.querySelector('.chart-title')?.textContent).toContain(
      'Request to ready for an app with real data, auth included.',
    )
    // The slowest step is 41 s on a 44 s axis.
    const step = el.querySelector('.step:last-child') as HTMLElement
    expect(step.style.getPropertyValue('--shown')).toBe('41')
    expect(parseFloat((step.querySelector('.bar') as HTMLElement).style.width)).toBeCloseTo(
      (41 / 44) * 100,
    )
  })
})
