import { AutomergeStats } from '../../../homelab/stats'
import { median, span, speed } from './speed'

const SINCE = Date.parse('2026-09-06T00:00:00-05:00') / 1000
const DAY = 86400

function stats(merges: [number, number, number][]): AutomergeStats {
  return {
    since: '2026-09-06',
    automatic: 0,
    byHand: 0,
    updated: new Date((SINCE + 100 * DAY) * 1000).toISOString(),
    days: [],
    merges,
  }
}

describe('speed', () => {
  it('compares by hand the month before with Renovate in the latest 30 days', () => {
    const result = speed(
      stats([
        [SINCE - 10 * DAY, 7200, 0],
        [SINCE - 5 * DAY, 3600, 0],
        [SINCE - 40 * DAY, 99999, 0],
        [SINCE + 95 * DAY, 30, 1],
        [SINCE + 96 * DAY, 60, 1],
        [SINCE + 97 * DAY, 50000, 0],
        [SINCE + 10 * DAY, 99999, 1],
      ]),
    )!
    expect(result.before).toBe(5400)
    expect(result.latest).toBe(45)
    expect(result.times).toBe(120)
  })

  it('has nothing to say without both sides', () => {
    expect(speed(stats([[SINCE - DAY, 60, 0]]))).toBeNull()
    expect(speed({ ...stats([]), merges: undefined })).toBeNull()
  })
})

describe('median', () => {
  it('takes the middle, or the mean of the two middles', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 2, 3])).toBe(2.5)
  })
})

describe('span', () => {
  it('picks a unit a person would say', () => {
    expect(span(59)).toBe('59 seconds')
    expect(span(720)).toBe('12 minutes')
    expect(span(5.6 * 3600)).toBe('5.6 hours')
    expect(span(3 * DAY)).toBe('3 days')
  })
})
