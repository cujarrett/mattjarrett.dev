import { afterNextRender, DestroyRef, DOCUMENT, inject, PLATFORM_ID, signal } from '@angular/core'
import { isPlatformBrowser } from '@angular/common'

// Calls step once a frame with the seconds since the last one, until it returns false.
// The prerender has no window, so nothing here runs until the browser has drawn the page.
export function frameLoop(step: (seconds: number) => boolean) {
  const platformId = inject(PLATFORM_ID)
  const doc = inject(DOCUMENT)
  const ready = signal(false)
  let win: Window | null = null
  let frame = 0
  let last = 0

  afterNextRender(() => {
    if (!isPlatformBrowser(platformId)) return
    win = doc.defaultView
    ready.set(win !== null)
  })
  inject(DestroyRef).onDestroy(() => win?.cancelAnimationFrame(frame))

  const tick = (now: number) => {
    // A background tab pauses frames. The cap stops one huge jump on return.
    const seconds = Math.min((now - last) / 1000, 0.1)
    last = now
    frame = step(seconds) && win ? win.requestAnimationFrame(tick) : 0
  }

  return {
    ready: ready.asReadonly(),
    reducedMotion: () => win?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? true,
    start: () => {
      if (!win || frame) return
      last = win.performance.now()
      frame = win.requestAnimationFrame(tick)
    },
  }
}
