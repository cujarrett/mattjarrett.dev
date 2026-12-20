import { ChangeDetectionStrategy, Component, afterNextRender, inject } from '@angular/core'
import { DOCUMENT } from '@angular/common'
import { ActivatedRoute } from '@angular/router'
import { Nav } from '../nav/nav'
import { Hero } from '../hero/hero'
import { About } from '../about/about'
import { Homelab } from '../homelab/homelab'
import { Platform } from '../homelab/platform/platform'
import { Portfolio } from '../portfolio/portfolio'
import { Contact } from '../contact/contact'

@Component({
  selector: 'app-home',
  imports: [Nav, Hero, About, Portfolio, Homelab, Platform, Contact],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  constructor() {
    const section: string | undefined = inject(ActivatedRoute).snapshot.data['section']
    const document = inject(DOCUMENT)
    afterNextRender(() => {
      const target = section && document.getElementById(section)
      if (!target) return
      // Live charts above the section grow as their numbers arrive and push it down,
      // so it is put back in view until the reader scrolls on their own.
      // Instant: the page's smooth scrolling would be cut short by the router.
      const hold = new ResizeObserver(() => target.scrollIntoView({ behavior: 'instant' }))
      const stop = () => hold.disconnect()
      // main, since html and body are fixed to the screen's height and never resize.
      hold.observe(target.closest('main') ?? document.body)
      for (const event of ['wheel', 'touchstart', 'keydown']) {
        document.addEventListener(event, stop, { once: true, passive: true })
      }
      setTimeout(stop, 4000)
    })
  }
}
