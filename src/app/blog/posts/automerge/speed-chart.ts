import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { DecimalPipe } from '@angular/common'
import { Speed, span } from './speed'

// The month-over-month result. By hand on the left and automerge on the right,
// lined up with the bins below.
@Component({
  selector: 'app-speed-chart',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './speed-chart.html',
  styleUrl: './speed-chart.css',
})
export class SpeedChart {
  readonly speed = input.required<Speed>()

  // Number and unit apart, so the number can be set much larger.
  protected readonly before = computed(() => span(this.speed().before).split(' '))
  protected readonly latest = computed(() => span(this.speed().latest).split(' '))
}
