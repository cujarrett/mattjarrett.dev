import { Pile, ballRadius, levelHeight, pourAt } from './floor'

describe('Pile', () => {
  const radius = 3.5
  const width = 300
  const count = 400
  const height = 160
  const pile = new Pile(width, height, radius)
  // Poured from the middle, a few balls a step, then left to settle.
  for (let step = 0; step < 4000; step++) {
    if (pile.balls.length < count && step % 2 === 0) {
      pile.add(width / 2 + ((step * 7919) % 11) - 5, 10, 'lime')
    }
    pile.step()
  }
  const { balls } = pile

  // Each ball takes 7px but draws 6px wide, so a little squash under weight never shows.
  it('never lets the drawn dots overlap', () => {
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const gap = Math.hypot(balls[i].x - balls[j].x, balls[i].y - balls[j].y)
        expect(gap).toBeGreaterThan(6)
      }
    }
  })

  it('keeps every ball inside the box', () => {
    for (const b of balls) {
      expect(b.x).toBeGreaterThanOrEqual(radius - 0.01)
      expect(b.x).toBeLessThanOrEqual(width - radius + 0.01)
      expect(b.y).toBeLessThanOrEqual(height - radius + 0.01)
    }
  })

  it('flows out mostly level instead of standing as a cone', () => {
    const level = levelHeight(count, width, radius)
    const top = height - Math.min(...balls.map((b) => b.y))
    expect(top).toBeLessThan(level * 1.6)
  })
})

describe('Pile lift', () => {
  it('floats every ball up and out of the box', () => {
    const pile = new Pile(120, 80, 3.5)
    for (let i = 0; i < 60; i++) pile.add(10 + ((i * 37) % 100), 10 + (i % 5) * 8, 'lime')
    for (let step = 0; step < 600; step++) pile.step()
    pile.lift()
    for (let step = 0; step < 1200; step++) pile.step()
    expect(pile.balls).toHaveLength(0)
  })
})

describe('pourAt', () => {
  it('pours more balls each second than the second before', () => {
    let seed = 1
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const times = Array.from({ length: 3000 }, () => pourAt(3, random))
    const seconds = [0, 1, 2].map((s) => times.filter((t) => t >= s && t < s + 1).length)
    expect(seconds[1]).toBeGreaterThan(seconds[0] * 2)
    expect(seconds[2]).toBeGreaterThan(seconds[1] * 1.4)
    expect(Math.max(...times)).toBeLessThanOrEqual(3)
  })
})

describe('ballRadius', () => {
  it('keeps the pile the same height as the merges add up', () => {
    for (const count of [1500, 3000, 6000]) {
      const radius = ballRadius(count, 700, 390)
      expect(Math.abs(levelHeight(count, 700, radius) - 390)).toBeLessThan(20)
    }
  })

  it('caps the size when there are only a few balls', () => {
    expect(ballRadius(3, 700, 390)).toBe(8)
  })
})
