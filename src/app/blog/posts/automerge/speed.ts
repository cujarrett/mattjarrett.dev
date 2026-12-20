import { AutomergeStats } from '../../../homelab/stats'

const DAY = 86400

export interface Speed {
  // Typical time to merge, in seconds: by hand the month before, by Renovate the last 30 days.
  before: number
  latest: number
  // How many times faster the latest is.
  times: number
}

export function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

// Medians, not means: a few majors sit open for a week and would swamp the rest.
export function speed(stats: AutomergeStats): Speed | null {
  const merges = stats.merges ?? []
  // Automerge went on at midnight in Chicago, which was five hours behind UTC that day.
  const since = Date.parse(`${stats.since}T00:00:00-05:00`) / 1000
  const now = Date.parse(stats.updated) / 1000
  const before = merges.filter(([at, , auto]) => at >= since - 30 * DAY && at < since && !auto)
  const latest = merges.filter(([at, , auto]) => at >= now - 30 * DAY && auto)
  if (!before.length || !latest.length) return null
  const b = median(before.map(([, seconds]) => seconds))
  const l = median(latest.map(([, seconds]) => seconds))
  return { before: b, latest: l, times: Math.round(b / Math.max(l, 1)) }
}

// "59 seconds", "12 minutes", "5.6 hours" or "2.1 days".
export function span(seconds: number): string {
  if (seconds < 90) return `${Math.round(seconds)} seconds`
  if (seconds < 5400) return `${Math.round(seconds / 60)} minutes`
  if (seconds < DAY * 2) return `${Math.round((seconds / 3600) * 10) / 10} hours`
  return `${Math.round((seconds / DAY) * 10) / 10} days`
}
