import { Stop } from './policy'

export type Layout = 'wide' | 'tall'
// A box on the chart. "skip" is a detour around a box, so it has none of its own.
export type Place = Exclude<Stop, 'skip'>

export interface Point {
  x: number
  y: number
}

export interface Box extends Point {
  id: Place
  lines: string[]
  left: number
  top: number
  w: number
  h: number
  // A question has fully round ends.
  rx: number
  tone?: 'good' | 'bad'
}

export interface Note extends Point {
  text: string
  turn: number
  // Lights up when the update takes this stop.
  stop?: Stop
}

export interface Chart {
  layout: Layout
  width: number
  height: number
  // Empty space above the drawing that the view leaves out.
  top: number
  boxes: Box[]
  lines: { d: string; dashed: boolean }[]
  // id: the box the arrow points into.
  arrows: (Point & { turn: number; id: Place })[]
  notes: Note[]
}

const MAIN: Place[] = ['release', 'wait', 'capped', 'major', 'ci', 'merge']
const EXITS: { id: Place; from: Place; via: string; onward: string }[] = [
  { id: 'closed', from: 'capped', via: 'yes', onward: 'no' },
  { id: 'review', from: 'major', via: 'yes', onward: 'no' },
  { id: 'open', from: 'ci', via: 'no', onward: 'yes' },
]
// Two short lines fit bigger type than one long one.
const LABELS: Record<Place, string[]> = {
  release: ['New', 'update'],
  wait: ['Wait', '7 days'],
  capped: ['Version', 'on hold?'],
  major: ['Major or', 'deny list?'],
  ci: ['CI', 'green?'],
  merge: ['Automerge'],
  closed: ['No pull', 'request'],
  review: ['Human', 'review'],
  open: ['Stays', 'open'],
}

// wide: the path runs left to right and the ways out drop below it.
// tall: the path runs down and the ways out sit to its right.
const FRAMES = {
  wide: { width: 1040, height: 330, w: 146, h: 60, exitW: 146, detour: 70 },
  tall: { width: 360, height: 660, w: 164, h: 56, exitW: 124, detour: 22 },
}

// How far above the dot its label rides, so it clears the box the dot is passing through.
export const tagLift = (layout: Layout) => FRAMES[layout].h / 2 + 20

export function center(layout: Layout, place: Place): Point {
  const i = MAIN.indexOf(place)
  if (i >= 0) return layout === 'wide' ? { x: 82 + i * 175, y: 150 } : { x: 124, y: 66 + i * 108 }
  const from = center(layout, EXITS.find((exit) => exit.id === place)!.from)
  return layout === 'wide' ? { x: from.x, y: 280 } : { x: 292, y: from.y }
}

const between = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

// The way around "Wait 7 days". It leaves the path before the box and joins after it.
function detour(layout: Layout): Point[] {
  const wait = center(layout, 'wait')
  const out = between(center(layout, 'release'), wait)
  const back = between(wait, center(layout, 'capped'))
  const side = FRAMES[layout].detour
  return layout === 'wide'
    ? [out, { x: out.x, y: side }, { x: back.x, y: side }, back]
    : [out, { x: side, y: out.y }, { x: side, y: back.y }, back]
}

export const pathD = (points: Point[]) =>
  points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('')

const span = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)

export interface Track {
  points: Point[]
  total: number
  // How far along the line each stop sits, 0 to 1.
  reach: { stop: Stop; at: number }[]
}

// The line one update travels, through every stop on its route.
export function track(route: Stop[], layout: Layout): Track {
  const points: Point[] = []
  const marks: { stop: Stop; index: number }[] = []
  for (const stop of route) {
    if (stop === 'skip') {
      points.push(...detour(layout))
      marks.push({ stop, index: points.length - 2 })
    } else {
      points.push(center(layout, stop))
      marks.push({ stop, index: points.length - 1 })
    }
  }
  const lengths = points.map((_, i) =>
    points.slice(1, i + 1).reduce((sum, p, j) => sum + span(points[j], p), 0),
  )
  const total = lengths[lengths.length - 1] || 1
  return {
    points,
    total,
    reach: marks.map(({ stop, index }) => ({ stop, at: lengths[index] / total })),
  }
}

// The point a share of the way along the line, 0 to 1.
export function pointAt({ points, total }: Track, share: number): Point {
  let left = Math.min(Math.max(share, 0), 1) * total
  for (let i = 1; i < points.length; i++) {
    const length = span(points[i - 1], points[i])
    if (left <= length || i === points.length - 1) {
      const t = length ? Math.min(left / length, 1) : 0
      return {
        x: points[i - 1].x + (points[i].x - points[i - 1].x) * t,
        y: points[i - 1].y + (points[i].y - points[i - 1].y) * t,
      }
    }
    left -= length
  }
  return points[0]
}

// Everything on the chart that does not move.
export function chart(layout: Layout): Chart {
  const frame = FRAMES[layout]
  const wide = layout === 'wide'
  const box = (id: Place, w: number): Box => {
    const { x, y } = center(layout, id)
    const exit = !MAIN.includes(id)
    return {
      id,
      lines: LABELS[id],
      x,
      y,
      left: x - w / 2,
      top: y - frame.h / 2,
      w,
      h: frame.h,
      rx: LABELS[id].at(-1)!.endsWith('?') ? frame.h / 2 : 2,
      tone: id === 'merge' ? 'good' : exit ? 'bad' : undefined,
    }
  }
  const main = MAIN.map((id) => box(id, frame.w))
  const exits = EXITS.map((exit) => box(exit.id, frame.exitW))
  const way = detour(layout)
  const notes: Note[] = [
    wide
      ? { x: (way[1].x + way[2].x) / 2, y: frame.detour - 12, text: 'security fix', turn: 0 }
      : { x: frame.detour - 9, y: (way[1].y + way[2].y) / 2, text: 'security fix', turn: -90 },
  ]
  notes[0].stop = 'skip'
  for (const exit of EXITS) {
    const from = center(layout, exit.from)
    const to = center(layout, exit.id)
    const next = center(layout, MAIN[MAIN.indexOf(exit.from) + 1])
    notes.push(
      wide
        ? { x: from.x + 18, y: from.y + frame.h / 2 + 16, text: exit.via, turn: 0, stop: exit.id }
        : { x: (from.x + to.x) / 2 + 10, y: from.y - 9, text: exit.via, turn: 0, stop: exit.id },
      wide
        ? { x: (from.x + next.x) / 2 - 3, y: from.y - 10, text: exit.onward, turn: 0 }
        : { x: from.x + 18, y: (from.y + next.y) / 2 + 4, text: exit.onward, turn: 0 },
    )
  }
  return {
    layout,
    width: frame.width,
    height: frame.height,
    top: wide ? 36 : 0,
    boxes: [...main, ...exits],
    lines: [
      { d: pathD(main), dashed: false },
      ...EXITS.map((exit) => ({
        d: pathD([center(layout, exit.from), center(layout, exit.id)]),
        dashed: false,
      })),
      { d: pathD(way), dashed: true },
    ],
    // Each arrow sits on the edge where the line enters a box.
    arrows: [
      ...main
        .slice(1)
        .map((b) =>
          wide
            ? { id: b.id, x: b.left, y: b.y, turn: 0 }
            : { id: b.id, x: b.x, y: b.top, turn: 90 },
        ),
      ...exits.map((b) =>
        wide ? { id: b.id, x: b.x, y: b.top, turn: 90 } : { id: b.id, x: b.left, y: b.y, turn: 0 },
      ),
    ],
    notes,
  }
}
