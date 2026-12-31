import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { IMAGE_LOADER, ImageLoaderConfig } from '@angular/common'
import { routes } from './app.routes'
import { posts } from './blog/posts'
import { Stats } from './homelab/stats'

// Pages fetch live numbers after render. Never answering keeps tests off the network.
const pending = () => new Promise<never>(() => undefined)
const offlineStats = {
  clusterKept: new Map(),
  cluster: pending,
  platform: pending,
  automerge: pending,
}

describe('routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: IMAGE_LOADER, useValue: (config: ImageLoaderConfig) => config.src },
        { provide: Stats, useValue: offlineStats },
      ],
    })
  })

  it('serves the home page at /', async () => {
    const harness = await RouterTestingHarness.create('/')
    expect(harness.routeNativeElement!.querySelector('app-hero')).toBeTruthy()
  })

  it('gives every post a tile on the home page', async () => {
    const harness = await RouterTestingHarness.create('/')
    const titles = [...harness.routeNativeElement!.querySelectorAll('.post-title')].map(
      (t) => t.textContent,
    )
    expect(titles.sort()).toEqual(posts.map((post) => post.title).sort())
  })

  it('serves the home page at /blog too, for the old blog front page', async () => {
    const harness = await RouterTestingHarness.create('/blog')
    expect(harness.routeNativeElement!.querySelector('#blog')).toBeTruthy()
  })

  it('lists posts newest first', () => {
    expect(posts.map((post) => post.date)).toEqual(
      posts
        .map((post) => post.date)
        .sort()
        .reverse(),
    )
  })

  for (const post of posts) {
    it(`renders /${post.slug}`, async () => {
      const harness = await RouterTestingHarness.create(`/${post.slug}`)
      expect(harness.routeNativeElement!.querySelector('h1')?.textContent?.trim()).toBe(post.title)
    })
  }
})
