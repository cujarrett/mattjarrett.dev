import {
  ChangeDetectionStrategy,
  Component,
  AfterViewInit,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core'
import { DOCUMENT, DatePipe, NgOptimizedImage } from '@angular/common'
import { Meta } from '@angular/platform-browser'
import { RouterLink } from '@angular/router'
import { featureImage, posts } from '../posts'

// The address readers and link previews should treat as the post's home.
const SITE = 'https://mattjarrett.dev'

// An unhurried reading pace, in words a minute.
const WORDS_PER_MINUTE = 230
// Time to take in each chart or photo, in seconds.
const SECONDS_PER_FIGURE = 12
// Matches the phone rule in post-shell.css, where the title wraps.
const PHONE = '(max-width: 40rem)'

// Every post wraps its body in this. It draws the title, date and feature image,
// and sets the tags a link preview reads.
@Component({
  selector: 'app-post-shell',
  imports: [DatePipe, NgOptimizedImage, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './post-shell.html',
  styleUrl: './post-shell.css',
  // Every chart and link inside the post reads these, so each post has its own palette.
  host: {
    '[style.--color-accent]': 'post().theme',
    '[style.--color-s1]': 'post().theme',
    '[style.--color-s2]': 'post().second',
  },
})
export class PostShell implements AfterViewInit {
  readonly slug = input.required<string>()

  private readonly meta = inject(Meta)
  private readonly document = inject(DOCUMENT)
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title')
  private readonly prose = viewChild.required<ElementRef<HTMLElement>>('prose')
  protected readonly minutes = signal(0)

  protected readonly post = computed(() => {
    const post = posts.find((p) => p.slug === this.slug())
    if (!post) throw new Error(`No post is registered for "${this.slug()}"`)
    return post
  })
  protected readonly image = computed(() => featureImage(this.slug()))
  // The list is newest first, so the next one down is the older post.
  protected readonly older = computed(() => posts[posts.indexOf(this.post()) + 1] ?? null)
  protected readonly newer = computed(() => posts[posts.indexOf(this.post()) - 1] ?? null)

  // Counted from the rendered words, so it stays right as a post changes.
  // Runs on the prerender too, so the time is in the page from the start.
  ngAfterViewInit() {
    this.minutes.set(readingMinutes(this.prose().nativeElement))
  }

  constructor() {
    // CSS guesses the title size from its length. This makes it fill the line exactly,
    // since the system font's width varies by device. Phones wrap instead.
    afterRenderEffect((onCleanup) => {
      this.post()
      const text = this.title().nativeElement
      const h1 = text.parentElement!
      const fit = () => {
        h1.style.fontSize = ''
        if (matchMedia(PHONE).matches) return
        const size = parseFloat(getComputedStyle(h1).fontSize)
        h1.style.fontSize = `${(size * h1.clientWidth * 0.995) / text.offsetWidth}px`
      }
      const watch = new ResizeObserver(fit)
      watch.observe(h1.parentElement!)
      onCleanup(() => watch.disconnect())
    })
    effect(() => {
      const post = this.post()
      const url = `${SITE}/${post.slug}/`
      // index.html names the home page, which would mark every post as a copy of it.
      this.document.querySelector('link[rel="canonical"]')?.setAttribute('href', url)
      this.meta.updateTag({ name: 'description', content: post.description })
      this.meta.updateTag({ property: 'og:type', content: 'article' })
      this.meta.updateTag({ property: 'og:title', content: post.title })
      this.meta.updateTag({ property: 'og:description', content: post.description })
      this.meta.updateTag({ property: 'og:url', content: url })
      this.meta.updateTag({ property: 'og:image', content: SITE + this.image() })
    })
  }
}

// Minutes to read the prose and look at each chart or photo.
// Words inside charts and figures count as looking, not reading.
export function readingMinutes(prose: HTMLElement): number {
  const blocks = Array.from(prose.querySelectorAll('p, li, blockquote, h2, h3')).filter(
    (el) => !isInChart(el, prose),
  )
  const words = blocks.reduce(
    (sum, el) => sum + (el.textContent ?? '').split(/\s+/).filter(Boolean).length,
    0,
  )
  const figures = Array.from(prose.children).filter(
    (el) => el.tagName === 'FIGURE' || el.tagName.includes('-'),
  ).length
  return Math.ceil(words / WORDS_PER_MINUTE + (figures * SECONDS_PER_FIGURE) / 60)
}

// Charts are components, so any custom element between the text and the prose is one.
function isInChart(el: Element, prose: HTMLElement): boolean {
  for (let at = el.parentElement; at && at !== prose; at = at.parentElement) {
    if (at.tagName.includes('-') || at.tagName === 'FIGURE') return true
  }
  return false
}
