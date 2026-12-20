import { ChangeDetectionStrategy, Component } from '@angular/core'
import { RouterLink } from '@angular/router'
import { Reveal } from '../shared/reveal'
import { Cluster } from './cluster/cluster'

@Component({
  selector: 'app-homelab',
  imports: [Reveal, Cluster, RouterLink],
  templateUrl: './homelab.html',
  styleUrl: './homelab.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Homelab {}
