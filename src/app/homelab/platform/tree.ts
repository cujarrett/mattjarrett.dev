// One color per thing, the same in the bars and the tree.
const COLORS: Record<string, string> = {
  'Web app': '#19e0e6',
  API: '#ff2ec4',
  'SQL database': '#4a82ff',
  'NoSQL table': '#ffd500',
  'Storage bucket': '#ff9d0a',
  'Event topic': '#ff3b4a',
  Workflows: '#9b5cff',
}

export const colorOf = (name: string) => COLORS[name] ?? '#ffffff'

interface Ask {
  name: string
  // The things worth naming. The headline carries the full count.
  makes: Thing[]
}

interface Thing {
  name: string
  // What a builder never asked for and gets anyway. Highlighted.
  magic?: boolean
  // What it leads to in turn.
  then?: Thing
  // Its connection details go back to the API that uses it.
  binds?: boolean
}

const MESH: Thing = { name: 'Service mesh config', magic: true }
const BINDINGS: Thing = { name: 'Service bindings', magic: true }
// The API's own access to this one database, table, bucket or namespace.
// A password in the rack and an IAM role in AWS, so it is named for what it does.
const ACCESS: Thing = { name: 'Scoped access', magic: true, binds: true }

// The files in the sandbox demo.
// Names are what an app talks to, so they hold on private and public cloud alike.
const ASKS: Ask[] = [
  {
    name: 'Web app',
    makes: [
      { name: 'Deployment', then: { name: 'Pod' } },
      { name: 'HTTPS route', then: { name: 'Rate limit', magic: true } },
      MESH,
    ],
  },
  {
    name: 'API',
    makes: [
      { name: 'Deployment', then: { name: 'Pod', then: { name: 'App metrics', magic: true } } },
      { name: 'SPIFFE identity', magic: true, then: { name: '1-hour AWS keys', magic: true } },
      { name: 'Entra app roles', magic: true },
      { name: 'Redis cache', then: BINDINGS },
      MESH,
    ],
  },
  {
    name: 'SQL database',
    makes: [{ name: 'Postgres', then: ACCESS }],
  },
  { name: 'NoSQL table', makes: [{ name: 'DynamoDB table', then: ACCESS }] },
  { name: 'Storage bucket', makes: [{ name: 'S3 bucket', then: ACCESS }] },
  {
    name: 'Event topic',
    makes: [{ name: 'NATS stream', then: { name: 'Consumer', binds: true } }],
  },
  { name: 'Workflows', makes: [{ name: 'Temporal namespace', then: ACCESS }] },
]

export interface Box {
  name: string
  color: string
  // Which ask it grows from, counted from the top. Staggers the light.
  ask: number
  kind: 'root' | 'ask' | 'thing' | 'magic'
  // Steps from the ask. Sets when it shows.
  step: number
  x: number
  // Middle of the box.
  y: number
  w: number
}

export interface Tree {
  width: number
  height: number
  // The one start point, with a line to each ask.
  root: Box
  rootLines: Line[]
  // Where the asks and everything after them sit, past the root.
  dx: number
  dy: number
  boxes: Box[]
  lines: Line[]
}

interface Line {
  d: string
  step: number
  ask: number
  color: string
}

const ROOT_WIDTH = 96
const ROOT_COLOR = '#c8ff2e'

const ASK_WIDTH = 120
const ROW = 31
// Air between one ask's limbs and the next.
const AIR = 16
const LANE = 10

// Left edge and width of each step after the ask.
type Steps = { x: number; w: number }[]
const WIDE: Steps = [
  { x: 156, w: 156 },
  { x: 332, w: 124 },
  { x: 476, w: 108 },
]
// A phone has room for two steps, so a third goes on the line below.
const PHONE: Steps = [
  { x: 28, w: 156 },
  { x: 200, w: 124 },
]

// The root on the left, level with the middle of the asks.
export function wide(): Tree {
  const tree = draw(WIDE, (ask, top) => {
    const middle = top + ((ask.makes.length - 1) * ROW) / 2
    const { x } = WIDE[0]
    const bend = (ASK_WIDTH + x) / 2
    return {
      ask: middle,
      first: top,
      limb: (y) => `M${ASK_WIDTH} ${middle}C${bend} ${middle} ${bend} ${y} ${x} ${y}`,
    }
  })
  const dx = ROOT_WIDTH + 40
  const asks = tree.boxes.filter((b) => b.kind === 'ask')
  const y = (asks[0].y + asks[asks.length - 1].y) / 2
  const bend = (ROOT_WIDTH + dx) / 2
  return {
    ...tree,
    width: tree.width + dx,
    root: root(y),
    rootLines: asks.map((a) => ({
      d: `M${ROOT_WIDTH} ${y}C${bend} ${y} ${bend} ${a.y} ${dx} ${a.y}`,
      step: 1,
      ask: a.ask,
      color: a.color,
    })),
    dx,
    dy: 0,
  }
}

// The root on top, and each ask above what it becomes, so the words stay readable on a phone.
export function phone(): Tree {
  const tree = draw(PHONE, (_, top) => ({
    ask: top,
    first: top + ROW,
    limb: (y) => `M12 ${top + 13}V${y - 6}Q12 ${y} 18 ${y}H${PHONE[0].x}`,
  }))
  const dx = 20
  const dy = ROW + 8
  return {
    ...tree,
    width: tree.width + dx,
    height: tree.height + dy,
    root: root(14),
    rootLines: tree.boxes
      .filter((b) => b.kind === 'ask')
      .map((a) => {
        const y = a.y + dy
        return { d: `M8 27V${y - 6}Q8 ${y} 14 ${y}H${dx}`, step: 1, ask: a.ask, color: a.color }
      }),
    dx,
    dy,
  }
}

function root(y: number): Box {
  return {
    name: 'Your app',
    color: ROOT_COLOR,
    ask: 0,
    kind: 'root',
    step: 0,
    x: 0,
    y,
    w: ROOT_WIDTH,
  }
}

function draw(
  steps: Steps,
  place: (ask: Ask, top: number) => { ask: number; first: number; limb: (y: number) => string },
): Pick<Tree, 'width' | 'height' | 'boxes' | 'lines'> {
  const boxes: Box[] = []
  const lines: Line[] = []
  const binds: Box[] = []
  let y = 14
  for (const [index, ask] of ASKS.entries()) {
    const { ask: middle, first, limb } = place(ask, y)
    const color = colorOf(ask.name)
    boxes.push({
      name: ask.name,
      color,
      ask: index,
      kind: 'ask',
      step: 1,
      x: 0,
      y: middle,
      w: ASK_WIDTH,
    })
    y = first
    for (const made of ask.makes) {
      lines.push({ d: limb(y), step: 2, ask: index, color })
      let next: Thing | undefined = made
      for (let i = 0; next; i++, next = next.then) {
        const { x, w } = steps[Math.min(i, steps.length - 1)]
        const step = i + 2
        if (i >= steps.length) {
          y += ROW
          lines.push({ d: `M${x + 12} ${y - ROW + 13}V${y - 13}`, step, ask: index, color })
        } else if (i) {
          lines.push({
            d: `M${steps[i - 1].x + steps[i - 1].w} ${y}H${x}`,
            step,
            ask: index,
            color,
          })
        }
        const box: Box = {
          name: next.name,
          color,
          ask: index,
          kind: next.magic ? 'magic' : 'thing',
          step,
          x,
          y,
          w,
        }
        boxes.push(box)
        if (next.binds) binds.push(box)
      }
      y += ROW
    }
    y += AIR
  }

  // Everything the API uses comes back to it, each in its own lane so the lines never cross.
  const target = boxes.find((b) => b.name === BINDINGS.name)!
  const edge = target.x + target.w
  const lane = (i: number) => edge + LANE * (i + 1)
  binds.forEach((from, i) => {
    const x = lane(i)
    // Spread across the box's height, so every line lands on it however many there are.
    const end =
      target.y + ((binds.length - 1) / 2 - i) * Math.min(7, 18 / Math.max(1, binds.length - 1))
    const d = `M${from.x + from.w} ${from.y}H${x - 6}Q${x} ${from.y} ${x} ${from.y - 6}V${end + 6}Q${x} ${end} ${x - 6} ${end}H${edge}`
    lines.push({ d, step: from.step + 1, ask: from.ask, color: from.color })
  })

  const last = steps[steps.length - 1]
  const width = Math.max(last.x + last.w, lane(binds.length - 1) + 2)
  return { width, height: y - AIR - ROW + 14, boxes, lines }
}
