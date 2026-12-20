import { AutomergeStats } from '../../../homelab/stats'
import { liveSentence } from './sentence'

const DAY = 864e5

function stats(days: [automatic: number, byHand: number][], sinceIndex: number): AutomergeStats {
  const start = Date.parse('2026-09-01')
  const dated = days.map(([automatic, byHand], i) => ({
    date: new Date(start + i * DAY).toISOString().slice(0, 10),
    automatic,
    byHand,
  }))
  return {
    since: dated[sinceIndex].date,
    automatic: 1178,
    byHand: 61,
    updated: '2026-12-19T04:36:41Z',
    days: dated,
  }
}

describe('liveSentence', () => {
  const s = stats([[0, 0]], 0)
  const since = Date.parse(s.since)

  it('counts days for the first two months', () => {
    expect(liveSentence(s, since + 45 * DAY)).toBe(
      " After 45 days of automerge, Renovate is up to 1,178 and I'm at 61.",
    )
  })

  it('counts months after that', () => {
    expect(liveSentence(s, since + 104 * DAY)).toContain('After 3 months of')
  })

  it('counts years from two years on', () => {
    expect(liveSentence(s, since + 800 * DAY)).toContain('After 2 years of')
  })
})
