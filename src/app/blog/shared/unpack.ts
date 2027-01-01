import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  input,
} from '@angular/core'
import { SourceFile } from './pieces'
import { scrollScene } from './scroll-scene'
import { YamlCode } from './yaml-code'

// Time between one piece leaving its file and the next, in milliseconds.
const GAP = 55
// Time a piece spends in the air, in milliseconds. Slow enough that each frame overlaps the last,
// because a piece that jumps its own width per frame looks like dropped frames.
const FLIGHT = 900

// The files I write, one per row, with the pieces the platform makes from each on the right.
// The page holds the finished picture, so it reads complete without motion or JavaScript.
@Component({
  selector: 'app-unpack',
  imports: [YamlCode],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './unpack.html',
  styleUrl: './unpack.css',
})
export class Unpack {
  readonly files = input.required<SourceFile[]>()
  // Names that connect one file to another, each with its type.
  readonly names = input<Record<string, string>>({})

  private readonly host: HTMLElement = inject(ElementRef).nativeElement

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      for (const row of this.host.querySelectorAll('.row')) this.watch(row, destroyRef)
    })
  }

  // Each file waits for its own last group, so all its pieces are on screen when they fly.
  private watch(row: Element, destroyRef: DestroyRef) {
    let flights: Animation[] = []
    const pack = () => {
      for (const flight of flights) flight.cancel()
      flights = []
      row.classList.add('packed')
    }
    const unpack = () => {
      row.classList.remove('packed')
      flights = this.unpack(row)
    }
    const moves = scrollScene(row.querySelector('ul:last-child')!, destroyRef, unpack, pack)
    // Already on screen means already unpacking.
    if (moves && !flights.length) pack()
  }

  // A file sends out its pieces one by one.
  private unpack(row: Element): Animation[] {
    const file = row.querySelector('.file')!.getBoundingClientRect()
    const y = file.top + file.height / 2
    return [...row.querySelectorAll('li')].map((piece, i) => {
      // Leaves from the edge of the file nearest to where it lands.
      const x = Math.min(Math.max(centre(piece).x, file.left), file.right)
      return this.fly(piece, { x, y }, i * GAP)
    })
  }

  private fly(piece: HTMLElement, start: { x: number; y: number }, delay: number): Animation {
    const end = centre(piece)
    return piece.animate(
      [
        {
          transform: `translate(${start.x - end.x}px, ${start.y - end.y}px) scale(0.3)`,
          opacity: 0,
        },
        { opacity: 1, offset: 0.2 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: FLIGHT, delay, easing: 'ease-in-out', fill: 'backwards' },
    )
  }
}

function centre(el: Element): { x: number; y: number } {
  const box = el.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}
