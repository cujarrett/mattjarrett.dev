import { AutomergeStats } from '../../../homelab/stats'

const n = (count: number) => count.toLocaleString('en-US')

// The live sentence that ends the paragraph about the first month.
// It starts with a space, since it follows another sentence.
export function liveSentence(stats: AutomergeStats, now: number): string {
  const days = Math.floor((now - Date.parse(stats.since)) / 864e5)
  const months = Math.floor(days / 30.44)
  const span =
    days < 60
      ? `${days} days`
      : months < 24
        ? `${months} months`
        : `${Math.floor(months / 12)} years`
  return ` After ${span} of automerge, Renovate is up to ${n(stats.automatic)} and I'm at ${n(stats.byHand)}.`
}
