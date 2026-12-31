import { ChangeDetectionStrategy, Component } from '@angular/core'
import { NgOptimizedImage } from '@angular/common'
import { RouterLink } from '@angular/router'
import { PostShell } from '../../shared/post-shell'
import { YamlCode } from '../../shared/yaml-code'

@Component({
  selector: 'app-homelab',
  imports: [PostShell, YamlCode, NgOptimizedImage, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './homelab.html',
  styleUrl: './homelab.css',
})
export class Homelab {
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
