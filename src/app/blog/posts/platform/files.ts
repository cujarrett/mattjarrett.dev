import { SourceFile, compute, data, monitoring, networking, security } from '../../shared/pieces'

// The platform files in homelab-workspaces/my-vinyl. "…" stands for a cut value.
const API = `
apiVersion: platform.local.lab/v1alpha1
kind: Api
metadata:
  name: my-vinyl-api
  namespace: my-vinyl
spec:
  parameters:
    image: ghcr.io/…/my-vinyl-api:…
    repo: https://github.com/cujarrett/my-vinyl-api
    port: 8080
    replicas: 1
    host: my-vinyl-api.local.lab
    managedSecretRefs:
      - name: discogs-credentials
    cache:
      enabled: true
      backend: private-cloud
    provides:
      - name: collection
        auth: mesh
        allowedCallers:
          - {namespace: my-vinyl, app: my-vinyl}
    consumes:
      - {host: api.discogs.com}
`

const SPA = `
apiVersion: platform.local.lab/v1alpha1
kind: Spa
metadata:
  name: my-vinyl
  namespace: my-vinyl
spec:
  parameters:
    image: ghcr.io/…/my-vinyl:…
    repo: https://github.com/cujarrett/my-vinyl
    host: myvinyl.mattjarrett.dev
    contentSecurityPolicy: "default-src 'self'; …"
    replicas: 1
    size: sm
    apiProxies:
      - path: /api/
        app: my-vinyl-api
    publicConfig:
      apiUrl: /api/collection
`

const SECRET = `
apiVersion: platform.local.lab/v1alpha1
kind: ManagedSecret
metadata:
  name: discogs-credentials
  namespace: my-vinyl
spec:
  parameters:
    keys: [DISCOGS_TOKEN]
`

// Each file with every Kubernetes and AWS object the platform makes from it, read from the live
// cluster. To recount, follow spec.crossplane.resourceRefs from the file's resource.
export const FILES: SourceFile[] = [
  {
    name: 'my-vinyl-api.yaml',
    type: 'app',
    code: API,
    makes: [
      compute(['API', 'Deployment']),
      data(['Redis cache', 'Deployment']),
      networking(
        ['API address', 'HTTPRoute'],
        ['Safe headers', 'Middleware'],
        ['API service', 'Service'],
        ['Cache service', 'Service'],
        ['API encryption', 'PeerAuthentication'],
        ['Cache encryption', 'PeerAuthentication'],
        ['API callers', 'AuthorizationPolicy'],
        ['Cache callers', 'AuthorizationPolicy'],
        ['API reach', 'Sidecar'],
        ['Path to Discogs', 'ServiceEntry'],
        ['Path to secrets', 'ServiceEntry'],
        ['Path to AWS', 'ServiceEntry'],
      ),
      security(
        ['Firewall', 'NetworkPolicy'],
        ['API identity', 'ServiceAccount'],
        ['Token details', 'Secret'],
        ['Cache details', 'Secret'],
        ['AWS access', 'IAM Role'],
      ),
      monitoring(['Metrics', 'ServiceMonitor'], ['API uptime', 'PrometheusRule']),
    ],
  },
  {
    name: 'my-vinyl.yaml',
    type: 'app',
    code: SPA,
    makes: [
      compute(
        ['Web app', 'Deployment'],
        ['Server config', 'ConfigMap'],
        ['Public settings', 'ConfigMap'],
      ),
      networking(
        ['Web address', 'HTTPRoute'],
        ['Rate limit', 'Middleware'],
        ['Web service', 'Service'],
        ['Web encryption', 'PeerAuthentication'],
        ['Web callers', 'AuthorizationPolicy'],
        ['Web reach', 'Sidecar'],
      ),
      security(['Web identity', 'ServiceAccount']),
      monitoring(['Web uptime', 'PrometheusRule']),
    ],
  },
  {
    name: 'discogs-credentials.yaml',
    type: 'security',
    code: SECRET,
    makes: [security(['Discogs token', 'AWS Secret'])],
  },
]
