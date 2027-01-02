export interface Part {
  // The resource an app team asks for by name.
  kind: string
  // What it is, and the width of its colored tag on the map.
  label: string
  tag: number
  // What runs it.
  name: string
  // The part that connects to this one.
  from?: string
  data?: boolean
  // The middle of its box on the 640 by 480 map.
  x: number
  y: number
  icon: string
}

// Launchpad's map of its API demo. Icons are Lucide's (ISC), the same ones Launchpad uses.
export const PARTS: Part[] = [
  {
    kind: 'Spa',
    label: 'Website',
    tag: 120,
    name: 'nginx',
    x: 74,
    y: 238,
    icon: 'M4 4H20A2 2 0 0 1 22 6V18A2 2 0 0 1 20 20H4A2 2 0 0 1 2 18V6A2 2 0 0 1 4 4ZM10 4v4M2 8h20M6 4v4',
  },
  {
    kind: 'Api',
    label: 'API',
    tag: 75,
    name: 'Go',
    from: 'Spa',
    x: 270,
    y: 238,
    icon: 'M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z',
  },
  {
    kind: 'Sql',
    label: 'SQL',
    tag: 80,
    name: 'Postgres',
    from: 'Api',
    data: true,
    x: 400,
    y: 48,
    icon: 'M3 5A9 3 0 0 1 21 5A9 3 0 0 1 3 5V19A9 3 0 0 0 21 19V5M3 12A9 3 0 0 0 21 12',
  },
  {
    kind: 'Cache',
    label: 'Cache',
    tag: 101,
    name: 'Redis',
    from: 'Api',
    data: true,
    x: 562,
    y: 154,
    icon: 'M4 6H20A2 2 0 0 1 22 8V14A2 2 0 0 1 20 16H4A2 2 0 0 1 2 14V8A2 2 0 0 1 4 6ZM12 12v-2M12 18v-2M16 12v-2M16 18v-2M2 11h1.5M20 18v-2M20.5 11H22M4 18v-2M8 12v-2M8 18v-2',
  },
  {
    kind: 'NoSql',
    label: 'NoSQL',
    tag: 107,
    name: 'DynamoDB',
    from: 'Api',
    data: true,
    x: 562,
    y: 322,
    icon: 'M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1',
  },
  {
    kind: 'ObjectStorage',
    label: 'Storage',
    tag: 116,
    name: 'S3',
    from: 'Api',
    data: true,
    x: 400,
    y: 428,
    icon: 'M3 3H21A1 1 0 0 1 22 4V7A1 1 0 0 1 21 8H3A1 1 0 0 1 2 7V4A1 1 0 0 1 3 3ZM4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4',
  },
]

// Some of what the platform writes for that demo, by its name in Kubernetes or AWS.
export const KINDS = [
  'Deployment',
  'Service',
  'HTTPRoute',
  'ServiceAccount',
  'ConfigMap',
  'Secret',
  'Middleware',
  'Sidecar',
  'PeerAuthentication',
  'AuthorizationPolicy',
  'Role',
  'Cluster',
  'Table',
  'Bucket',
]
