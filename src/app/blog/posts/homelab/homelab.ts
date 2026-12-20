import { ChangeDetectionStrategy, Component } from '@angular/core'
import { NgOptimizedImage } from '@angular/common'
import { PostShell } from '../../shared/post-shell'
import { YamlCode } from '../../shared/yaml-code'
import { RequestPath } from './request-path'

@Component({
  selector: 'app-homelab',
  imports: [PostShell, YamlCode, NgOptimizedImage, RequestPath],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './homelab.html',
  styleUrl: './homelab.css',
})
export class Homelab {
  protected readonly topology = `[Internet]
      │
[Router]  192.168.1.1
      │
[GS305PP PoE Switch]  VLAN 10: 192.168.10.0/24
      ├── ctrl-1  192.168.10.100  k3s server
      ├── work-1  192.168.10.101  k3s agent
      ├── work-2  192.168.10.102  k3s agent
      └── work-3  192.168.10.103  k3s agent
`

  protected readonly wordpress = `apiVersion: platform.local.lab/v1alpha1
kind: WordPress
metadata:
  name: mattjarrett-com
spec:
  parameters:
    host: mattjarrett.com
    storageSize: "10Gi"
`
}
