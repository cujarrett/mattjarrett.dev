import { chart, center, pointAt, track } from './flow'
import { route } from './policy'

const patch = route({ kind: 'patch', pkg: 'most', ciGreen: true })
const major = route({ kind: 'major', pkg: 'most', ciGreen: true })
const security = route({ kind: 'security', pkg: 'most', ciGreen: true })

describe('track', () => {
  it('runs a patch straight from the new update to Automerge', () => {
    const line = track(patch, 'wide')
    expect(pointAt(line, 0)).toEqual(center('wide', 'release'))
    expect(pointAt(line, 1)).toEqual(center('wide', 'merge'))
    expect(line.reach.map((mark) => mark.stop)).toEqual(patch)
  })

  it('turns a major off the path to a human', () => {
    const line = track(major, 'wide')
    expect(pointAt(line, 1)).toEqual(center('wide', 'review'))
    expect(line.reach.at(-1)).toEqual({ stop: 'review', at: 1 })
  })

  it('takes a security fix around the wait', () => {
    const line = track(security, 'wide')
    const wait = center('wide', 'wait')
    expect(line.points.some((p) => p.x === wait.x && p.y === wait.y)).toBe(false)
    expect(line.total).toBeGreaterThan(track(patch, 'wide').total)
  })

  it('reaches each stop later than the one before', () => {
    for (const layout of ['wide', 'tall'] as const) {
      const at = track(security, layout).reach.map((mark) => mark.at)
      expect(at).toEqual([...at].sort((a, b) => a - b))
    }
  })
})

describe('pointAt', () => {
  it('stays on the line between two stops', () => {
    const line = track(patch, 'tall')
    const mid = pointAt(line, 0.5)
    expect(mid.x).toBe(center('tall', 'release').x)
    expect(mid.y).toBeGreaterThan(center('tall', 'release').y)
  })
})

describe('chart', () => {
  it('keeps every box inside the drawing', () => {
    for (const layout of ['wide', 'tall'] as const) {
      const c = chart(layout)
      expect(c.boxes).toHaveLength(9)
      for (const box of c.boxes) {
        expect(box.left).toBeGreaterThanOrEqual(0)
        expect(box.left + box.w).toBeLessThanOrEqual(c.width)
        expect(box.top + box.h).toBeLessThanOrEqual(c.height)
      }
    }
  })

  it('marks Automerge good and every other way out bad', () => {
    const tones = Object.fromEntries(chart('wide').boxes.map((box) => [box.id, box.tone]))
    expect(tones).toMatchObject({ merge: 'good', closed: 'bad', review: 'bad', open: 'bad' })
    expect(tones['wait']).toBeUndefined()
  })
})
