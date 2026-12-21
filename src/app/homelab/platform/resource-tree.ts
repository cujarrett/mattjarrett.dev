import { ChangeDetectionStrategy, Component } from '@angular/core'
import { phone, wide } from './tree'

// What a developer declares in git, and the main things the platform makes from it.
@Component({
  selector: 'app-resource-tree',
  templateUrl: './resource-tree.html',
  styleUrl: './resource-tree.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourceTree {
  protected readonly trees = [
    { layout: 'wide', ...wide() },
    { layout: 'phone', ...phone() },
  ]
}
