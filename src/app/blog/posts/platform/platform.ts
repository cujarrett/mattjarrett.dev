import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  afterNextRender,
  inject,
  signal,
} from '@angular/core'
import { NgOptimizedImage, isPlatformBrowser } from '@angular/common'
import { RouterLink } from '@angular/router'
import { PostShell } from '../../shared/post-shell'
import { PlatformStats, Stats } from '../../../homelab/stats'
import { YamlCode } from '../../shared/yaml-code'
import { BuildRace } from './build-race'

const API = `
apiVersion: platform.local.lab/v1alpha1
kind: Api
metadata:
  name: my-vinyl-api
spec:
  parameters:
    namespace: my-vinyl
    image: ghcr.io/cujarrett/my-vinyl-api:latest
    repo: https://github.com/cujarrett/my-vinyl-api
    port: 8080
    replicas: 1
    host: my-vinyl-api.local.lab
    tlsIssuer: local-lab-ca-issuer
    secretRef:
      name: discogs-credentials
    cache:
      enabled: true
`

const SPA = `
apiVersion: platform.local.lab/v1alpha1
kind: Spa
metadata:
  name: my-vinyl
spec:
  parameters:
    namespace: my-vinyl
    image: ghcr.io/cujarrett/my-vinyl:latest
    repo: https://github.com/cujarrett/my-vinyl
    host: myvinyl.mattjarrett.dev
    tlsIssuer: letsencrypt-prod
    replicas: 1
    size: sm
    apiProxy:
      enabled: true
      upstream: my-vinyl-api.my-vinyl.svc.cluster.local
`

@Component({
  selector: 'app-platform',
  imports: [PostShell, YamlCode, RouterLink, NgOptimizedImage, BuildRace],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './platform.html',
  styleUrl: './platform.css',
})
export class Platform {
  private readonly stats = inject(Stats)
  private readonly platformId = inject(PLATFORM_ID)

  protected readonly api = API
  protected readonly spa = SPA

  // Stays null when the fetch fails, and the live widgets stay off the page.
  protected readonly live = signal<PlatformStats | null>(null)

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) return
      this.stats.platform().then(
        ({ data }) => this.live.set(data),
        () => undefined,
      )
    })
  }
}
