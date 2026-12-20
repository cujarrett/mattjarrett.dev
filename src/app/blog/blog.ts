import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core'
import { RouterLink, RouterOutlet } from '@angular/router'

// The blog's look lives in blog.css, unscoped, so posts can share it.
// Rules there sit under :where(app-blog), which keeps them off the home page at their usual weight.
@Component({
  selector: 'app-blog',
  imports: [RouterLink, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  templateUrl: './blog.html',
  styleUrl: './blog.css',
})
export class Blog {}
