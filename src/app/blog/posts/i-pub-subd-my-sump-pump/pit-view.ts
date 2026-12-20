import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'

// A side view of the pit. The water, the float and the pump follow the inputs.
@Component({
  selector: 'app-pit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 140 150" role="img" [attr.aria-label]="label()">
      <rect
        class="water"
        x="31"
        y="41"
        width="78"
        height="100"
        [style.transform]="'scaleY(' + level() + ')'"
      />
      <path class="ground" d="M0 36H30V142H110V36H140" />
      <path class="marks" d="M103 61h7M103 121h7" />
      <text x="115" y="64">on</text>
      <text x="115" y="124">off</text>
      <path class="pipe" d="M70 120V12H140" />
      <path class="flow" [class.on]="pumping()" d="M70 120V12H140" />
      <rect class="pump" [class.on]="pumping()" x="57" y="118" width="26" height="23" rx="4" />
      <circle
        class="float"
        [class.on]="pumping()"
        cx="94"
        cy="141"
        r="5"
        [style.transform]="'translateY(' + -100 * level() + 'px)'"
      />
    </svg>
  `,
  styleUrl: './pit-view.css',
})
export class PitView {
  readonly level = input.required<number>()
  readonly pumping = input.required<boolean>()

  protected readonly label = computed(
    () => `A sump pit. The pump is ${this.pumping() ? 'running' : 'idle'}.`,
  )
}
