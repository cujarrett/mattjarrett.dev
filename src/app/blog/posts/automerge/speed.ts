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

// Milliseconds the race takes until automerge has merged, then until I have.
const FIRST = 300
const SECOND = 800

// Seconds on the shared clock this many milliseconds into the race.
// It runs evenly until automerge is done, then faster and faster through the hours that are left.
export function clockAt(ms: number, { before, latest }: Speed): number {
  if (ms < FIRST) return (ms / FIRST) * latest
  const share = Math.min((ms - FIRST) / SECOND, 1)
  return latest + (before - latest) * share ** 3
}

// "0:58" or "5:36:00".
export function clockFace(seconds: number): string {
  const two = (n: number) => String(Math.floor(n)).padStart(2, '0')
  const minutes = (seconds % 3600) / 60
  const hours = Math.floor(seconds / 3600)
  return `${hours ? `${hours}:${two(minutes)}` : Math.floor(minutes)}:${two(seconds % 60)}`
}
