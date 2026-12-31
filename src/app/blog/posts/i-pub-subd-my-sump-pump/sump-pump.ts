import { ChangeDetectionStrategy, Component } from '@angular/core'
import { NgOptimizedImage } from '@angular/common'
import { RouterLink } from '@angular/router'
import { PostShell } from '../../shared/post-shell'
import { Unpack } from '../../shared/unpack'
import { FILES } from './files'

@Component({
  selector: 'app-sump-pump',
  imports: [PostShell, Unpack, RouterLink, NgOptimizedImage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sump-pump.html',
  styleUrl: './sump-pump.css',
})
export class SumpPump {
  protected readonly files = FILES
  // The two names other files point at.
  protected readonly wiring = {
    'home-appliances': 'workflow',
    'sump-pump-monitor': 'workflow',
  }
}
