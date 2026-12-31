import {
  SourceFile,
  compute,
  messaging,
  monitoring,
  networking,
  security,
} from '../../shared/pieces'

// From homelab-workspaces/sump-pump, cut to the lines that matter here. "…" stands for a cut value.
const BRIDGE = `
apiVersion: platform.local.lab/v1alpha1
kind: Api
metadata:
  name: sump-pump-bridge
  namespace: sump-pump
spec:
  parameters:
    image: ghcr.io/…/sump-pump-bridge:…
    repo: https://github.com/cujarrett/sump-pump
    port: 8080
    host: sump-pump-bridge.local.lab
    consumes:
      - {address: 192.168.…, port: 80}
    topicRef:
      name: home-appliances
`

const TOPIC = `
apiVersion: platform.local.lab/v1alpha1
kind: Topic
metadata:
  name: home-appliances
  namespace: sump-pump
spec:
  parameters:
    streamName: HOME-APPLIANCES
    subjects:
      - home.appliance.>
    retention: limits
    maxAge: 720h
`

const SUBSCRIPTION = `
apiVersion: platform.local.lab/v1alpha1
kind: Subscription
metadata:
  name: sump-pump-monitor
  namespace: sump-pump
spec:
  parameters:
    topicRef:
      name: home-appliances
    filterSubject: home.appliance.sump-pump.>
    deliverPolicy: new
    ackPolicy: explicit
`

const CONSUMER = `
apiVersion: platform.local.lab/v1alpha1
kind: Api
metadata:
  name: sump-pump-consumer
  namespace: sump-pump
spec:
  parameters:
    image: ghcr.io/…/sump-pump-consumer:…
    repo: https://github.com/cujarrett/sump-pump
    port: 8080
    scrapeInterval: 10s
    subscriptionRef:
      name: sump-pump-monitor
`

// Each file with every object the platform makes from it, read from the live cluster.
// They follow the order of the flow above them in the post.
export const FILES: SourceFile[] = [
  {
    name: 'sump-pump-bridge.yaml',
    type: 'app',
    code: BRIDGE,
    makes: [
      compute(['Bridge', 'Deployment']),
      networking(
        ['Bridge address', 'HTTPRoute'],
        ['Safe headers', 'Middleware'],
        ['Bridge service', 'Service'],
        ['Bridge encryption', 'PeerAuthentication'],
        ['Bridge callers', 'AuthorizationPolicy'],
        ['Bridge reach', 'Sidecar'],
        ['Path to the meter', 'ServiceEntry'],
      ),
      security(['Firewall', 'NetworkPolicy'], ['Bridge identity', 'ServiceAccount']),
      monitoring(['Metrics', 'ServiceMonitor'], ['Bridge uptime', 'PrometheusRule']),
    ],
  },
  {
    name: 'home-appliances.yaml',
    type: 'workflow',
    code: TOPIC,
    makes: [messaging(['Event stream', 'NATS Stream'])],
  },
  {
    name: 'sump-pump-monitor.yaml',
    type: 'workflow',
    code: SUBSCRIPTION,
    makes: [messaging(['Pump events', 'NATS Consumer'])],
  },
  {
    name: 'sump-pump-consumer.yaml',
    type: 'app',
    code: CONSUMER,
    makes: [
      compute(['Stats', 'Deployment']),
      networking(
        ['Stats service', 'Service'],
        ['Stats encryption', 'PeerAuthentication'],
        ['Stats callers', 'AuthorizationPolicy'],
        ['Stats reach', 'Sidecar'],
      ),
      security(['Firewall', 'NetworkPolicy'], ['Stats identity', 'ServiceAccount']),
      monitoring(['Metrics', 'ServiceMonitor'], ['Stats uptime', 'PrometheusRule']),
    ],
  },
]
