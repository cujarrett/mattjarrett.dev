import { Injectable } from '@angular/core'

export type ClusterRange = '1d' | '7d' | '30d'

export interface ClusterStats {
  range: ClusterRange
  availability30d: number | null
  lastPowerOutage: string | null
  lastInternetOutage: string | null
  // Unix time of the clock hour the outage fell in. Set only for the first 24 hours.
  powerOutageHour?: number | null
  internetOutageHour?: number | null
  // Set only when no outage is on record: the first day the archive watched for one.
  powerWatchedSince?: string | null
  internetWatchedSince?: string | null
  nodes: { ready: number; total: number; cores: number; memoryBytes: number }
  pods: number
  apps: { synced: number; total: number }
  timestamps: number[]
  podSeries: (number | null)[]
  perNode: {
    name: string
    role: string
    // Running pods on a cluster node. An older homelab-stats leaves it out.
    pods?: number
    // CPU threads the machine has. An older homelab-stats leaves it out.
    cores?: number
    memoryBytes: number
    temperatureC: number | null
    temperature: (number | null)[]
    cpu: (number | null)[]
    memory: (number | null)[]
  }[]
  network: { in: (number | null)[]; out: (number | null)[] }
  disk: { read: (number | null)[]; write: (number | null)[] }
}

export interface BuildStep {
  name: string
  kind?: string
  where: 'pi' | 'aws' | 'entra' | 'app'
  seconds: number
}

export interface PlatformStats {
  workspaces: {
    count: number
    build: { totalSeconds: number; steps: BuildStep[] }
    workflowBuild?: { totalSeconds: number; steps: BuildStep[] }
  } | null
}

export interface AutomergeStats {
  since: string
  automatic: number
  byHand: number
  updated: string
  days: { date: string; automatic: number; byHand: number }[]
  // One row per pull request: when it merged, seconds it was open, and 1 when automatic.
  // An older homelab-stats leaves it out.
  merges?: [mergedAt: number, seconds: number, auto: number][]
}

// The numbers and when the API read them from their source, in milliseconds.
export interface Fresh<T> {
  data: T
  at: number
}

// Same origin, because the site's nginx forwards /api/stats/ to homelab-stats
// and the CSP only allows connect-src 'self'.
const BASE = '/api/stats'

@Injectable({ providedIn: 'root' })
export class Stats {
  // The last cluster numbers for each range, kept while the site is open.
  // Going back to the home page draws them at once, so the scroll position holds.
  // fetched: when this page last asked.
  readonly clusterKept = new Map<ClusterRange, Fresh<ClusterStats> & { fetched: number }>()

  cluster(range: ClusterRange): Promise<Fresh<ClusterStats>> {
    return get(`${BASE}/cluster?range=${range}`)
  }

  platform(): Promise<Fresh<PlatformStats>> {
    return get(`${BASE}/platform`)
  }

  automerge(): Promise<Fresh<AutomergeStats>> {
    return get(`${BASE}/automerge`)
  }
}

async function get<T>(url: string): Promise<Fresh<T>> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url} returned ${res.status}`)
  const at = Date.parse(res.headers.get('last-modified') ?? '')
  return { data: (await res.json()) as T, at: Number.isNaN(at) ? Date.now() : at }
}
