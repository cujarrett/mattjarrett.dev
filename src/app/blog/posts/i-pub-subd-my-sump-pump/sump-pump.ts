import { ChangeDetectionStrategy, Component } from '@angular/core'
import { NgOptimizedImage } from '@angular/common'
import { RouterLink } from '@angular/router'
import { PostShell } from '../../shared/post-shell'
import { YamlCode } from '../../shared/yaml-code'
import { PumpRun } from './pump-run'

@Component({
  selector: 'app-sump-pump',
  imports: [PostShell, YamlCode, RouterLink, NgOptimizedImage, PumpRun],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sump-pump.html',
  styleUrl: './sump-pump.css',
})
export class SumpPump {
  protected readonly api = `
apiVersion: platform.local.lab/v1alpha1
kind: Api
metadata:
  name: sump-pump-bridge
spec:
  parameters:
    namespace: sump-pump
    image: ghcr.io/cujarrett/sump-pump-bridge:latest
    port: 8080
    host: sump-pump-bridge.local.lab
    topicRef:
      name: home-appliances
`

  protected readonly topic = `
apiVersion: platform.local.lab/v1alpha1
kind: Topic
metadata:
  name: home-appliances
spec:
  parameters:
    streamName: HOME-APPLIANCES
    subjects:
      - "home.appliance.>"
    retention: limits
    maxAge: "720h"
`

  protected readonly subscription = `
apiVersion: platform.local.lab/v1alpha1
kind: Subscription
metadata:
  name: sump-pump-monitor
spec:
  parameters:
    topicRef:
      name: home-appliances
    filterSubject: "home.appliance.sump-pump.>"
    deliverPolicy: new
    ackPolicy: explicit
    ackWait: "30s"
`
}
