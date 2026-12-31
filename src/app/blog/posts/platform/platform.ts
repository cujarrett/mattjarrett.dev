import { ChangeDetectionStrategy, Component } from '@angular/core'
import { NgOptimizedImage } from '@angular/common'
import { RouterLink } from '@angular/router'
import { PostShell } from '../../shared/post-shell'
import { SandboxCta } from '../../../homelab/platform/sandbox-cta'
import { Unpack } from '../../shared/unpack'
import { FILES } from './files'

@Component({
  selector: 'app-platform',
  imports: [PostShell, RouterLink, NgOptimizedImage, SandboxCta, Unpack],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './platform.html',
  styleUrl: './platform.css',
})
export class Platform {
  protected readonly files = FILES
  // The two names other files point at.
  protected readonly wiring = { 'my-vinyl-api': 'app', 'discogs-credentials': 'security' }
}
