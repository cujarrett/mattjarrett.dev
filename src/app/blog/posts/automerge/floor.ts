// A ball in the pile. x from the left wall, y down from the top, in pixels.
export interface Ball {
  x: number
  y: number
  // Where it was last step. Speed is the gap between the two.
  px: number
  py: number
  colour: string
}

// Pixels per step squared, at 120 steps a second.
const GRAVITY = 0.11
// Share of speed a ball keeps each step it touches another. High, so the pile flows level.
const SLIP = 0.985
// Share of speed kept off the floor and walls: a small, real bounce.
const BOUNCE = 0.3
// Rounds of pushing touching balls apart each step. More rounds, less squash under weight.
const PASSES = 8

// Balls poured into a box, moved by gravity and by knocking into each other.
// Every pour plays out differently, since each ball enters with its own small nudge.
export class Pile {
  balls: Ball[] = []
  private gravity = GRAVITY

  constructor(
    readonly width: number,
    readonly height: number,
    readonly radius: number,
  ) {}

  add(x: number, y: number, colour: string, vx = 0, vy = 0) {
    this.balls.push({ x, y, px: x - vx, py: y - vy, colour })
  }

  // Turns gravity upside down. The balls float up and leave through the open top.
  lift() {
    this.gravity = -GRAVITY
  }

  // One step of motion. Returns the fastest speed any ball had, so callers know when it rests.
  step(): number {
    const { radius, width, height, balls } = this
    const size = radius * 2
    for (const b of balls) {
      const vx = b.x - b.px
      const vy = b.y - b.py
      b.px = b.x
      b.py = b.y
      b.x += vx
      b.y += vy + this.gravity
    }
    for (let pass = 0; pass < PASSES; pass++) {
      // Balls by grid cell, so each only checks its neighbours.
      const cells = new Map<number, Ball[]>()
      const key = (cx: number, cy: number) => cx * 4096 + cy
      for (const b of balls) {
        const k = key(Math.floor(b.x / size), Math.floor(b.y / size))
        const cell = cells.get(k)
        if (cell) cell.push(b)
        else cells.set(k, [b])
      }
      for (const b of balls) {
        const cx = Math.floor(b.x / size)
        const cy = Math.floor(b.y / size)
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            for (const o of cells.get(key(cx + dx, cy + dy)) ?? []) {
              if (o === b) continue
              const ox = o.x - b.x
              const oy = o.y - b.y
              const gap = Math.hypot(ox, oy)
              if (gap >= size || gap === 0) continue
              const push = (size - gap) / 2 / gap
              b.x -= ox * push
              b.y -= oy * push
              o.x += ox * push
              o.y += oy * push
              // Rubbing balls lose a little speed.
              b.px = b.x - (b.x - b.px) * SLIP
              b.py = b.y - (b.y - b.py) * SLIP
            }
          }
        }
        // Floor and walls push back, and send a little of the speed back the other way.
        if (b.y > height - radius) {
          b.y = height - radius
          b.py = b.y + (b.y - b.py) * BOUNCE
        }
        if (b.x < radius) {
          b.x = radius
          b.px = b.x + (b.x - b.px) * BOUNCE
        }
        if (b.x > width - radius) {
          b.x = width - radius
          b.px = b.x + (b.x - b.px) * BOUNCE
        }
      }
    }
    // Pushes in the last round can nudge a ball past an edge, so the box gets the last word.
    for (const b of balls) {
      b.x = Math.min(Math.max(b.x, radius), width - radius)
      b.y = Math.min(b.y, height - radius)
    }
    if (this.gravity < 0) this.balls = balls.filter((b) => b.y > -size)
    return this.balls.reduce((top, b) => Math.max(top, Math.hypot(b.x - b.px, b.y - b.py)), 0)
  }
}

// When one ball leaves the bucket, in seconds.
// The square root makes the flow grow steadily, like a bucket tipped further and further.
export function pourAt(length: number, random: () => number): number {
  return Math.sqrt(random()) * length
}

// How tall a level pile of this many balls stands in a box this wide, in pixels.
// Packed balls fill about 85% of the space they take.
export function levelHeight(count: number, width: number, radius: number): number {
  const area = (count * Math.PI * radius * radius) / 0.85
  return Math.ceil(area / width + radius * 2)
}

// The ball size that makes a level pile of this many balls stand this tall, in pixels.
export function ballRadius(count: number, width: number, height: number): number {
  const radius = Math.sqrt((width * height * 0.85) / (Math.max(count, 1) * Math.PI))
  return Math.min(Math.max(radius, 2), 8)
}
