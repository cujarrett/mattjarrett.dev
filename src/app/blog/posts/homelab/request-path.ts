import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  inject,
  signal,
} from '@angular/core'
import { isPlatformBrowser } from '@angular/common'
import { onceSeen } from '../../shared/seen'

interface Hop {
  name: string
  note: string
}

// One public request, hop by hop, from a browser to the WordPress pod.
@Component({
  selector: 'app-request-path',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './request-path.html',
  styleUrl: './request-path.css',
})
export class RequestPath {
  private readonly host = inject(ElementRef)
  private readonly platformId = inject(PLATFORM_ID)

  protected readonly hops: Hop[] = [
    { name: 'Browser', note: 'asks for the site' },
    { name: 'Cloudflare edge', note: 'ends public TLS' },
    { name: 'cloudflared', note: 'pod that dialed out' },
    { name: 'Traefik', note: 'ingress' },
    { name: 'WordPress', note: 'pod' },
  ]

  // Off until the diagram is seen, so the static page shows every hop lit.
  protected readonly playing = signal(false)

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) return
      onceSeen(this.host.nativeElement, () => this.playing.set(true), 0.6)
    })
  }

  // The class has to leave for a frame, or the browser will not run the animation again.
  protected send() {
    this.playing.set(false)
    requestAnimationFrame(() => this.playing.set(true))
  }
}
