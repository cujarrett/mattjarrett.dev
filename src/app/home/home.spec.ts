import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { IMAGE_LOADER, ImageLoaderConfig } from '@angular/common'
import { Home } from './home'
import { Stats } from '../homelab/stats'

// The homelab sections fetch live numbers after render. Never answering keeps
// these tests off the network.
const pending = () => new Promise<never>(() => undefined)
const offlineStats = {
  clusterKept: new Map(),
  cluster: pending,
  platform: pending,
  automerge: pending,
}

describe('Home', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        provideRouter([]),
        { provide: IMAGE_LOADER, useValue: (config: ImageLoaderConfig) => config.src },
        { provide: Stats, useValue: offlineStats },
      ],
    }).compileComponents()
  })

  it('should create', () => {
    const fixture = TestBed.createComponent(Home)
    expect(fixture.componentInstance).toBeTruthy()
  })

  it('should render the nav', () => {
    const fixture = TestBed.createComponent(Home)
    fixture.detectChanges()
    expect(fixture.nativeElement.querySelector('app-nav')).toBeTruthy()
  })

  it('should render the hero', () => {
    const fixture = TestBed.createComponent(Home)
    fixture.detectChanges()
    expect(fixture.nativeElement.querySelector('app-hero')).toBeTruthy()
  })

  it('should render the about section', () => {
    const fixture = TestBed.createComponent(Home)
    fixture.detectChanges()
    expect(fixture.nativeElement.querySelector('app-about')).toBeTruthy()
  })

  it('should render the portfolio', () => {
    const fixture = TestBed.createComponent(Home)
    fixture.detectChanges()
    expect(fixture.nativeElement.querySelector('app-portfolio')).toBeTruthy()
  })

  it('should render the homelab section', () => {
    const fixture = TestBed.createComponent(Home)
    fixture.detectChanges()
    expect(fixture.nativeElement.querySelector('app-homelab')).toBeTruthy()
  })

  it('should render the platform section', () => {
    const fixture = TestBed.createComponent(Home)
    fixture.detectChanges()
    expect(fixture.nativeElement.querySelector('app-platform')).toBeTruthy()
  })

  it('should render the contact section', () => {
    const fixture = TestBed.createComponent(Home)
    fixture.detectChanges()
    expect(fixture.nativeElement.querySelector('app-contact')).toBeTruthy()
  })
})
