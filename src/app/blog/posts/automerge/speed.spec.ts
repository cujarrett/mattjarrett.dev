import { AutomergeStats } from '../../../homelab/stats'
import { clockAt, clockFace, median, span, speed } from './speed'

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

describe('clockAt', () => {
  const race = { before: 20160, latest: 58, times: 348 }

  it('starts at zero, passes automerge first, and stops at my time', () => {
    expect(clockAt(0, race)).toBe(0)
    expect(clockAt(300, race)).toBe(58)
    expect(clockAt(1100, race)).toBe(20160)
    expect(clockAt(9000, race)).toBe(20160)
  })
})

describe('clockFace', () => {
  it('adds hours only once there are some', () => {
    expect(clockFace(58)).toBe('0:58')
    expect(clockFace(754)).toBe('12:34')
    expect(clockFace(20160)).toBe('5:36:00')
  })
})
