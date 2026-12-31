import { DestroyRef } from '@angular/core'

// Plays a scene when the reader scrolls down to it, and resets it when they scroll back above it.
// The two lines sit apart, so a small scroll near one of them cannot flicker.
// Returns false, and does nothing, for readers who asked for reduced motion.
export function scrollScene(
  target: Element,
  destroyRef: DestroyRef,
  play: () => void,
  reset: () => void,
): boolean {
  const win = target.ownerDocument.defaultView
  if (!win || win.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  let playing = false
  const check = () => {
    const top = target.getBoundingClientRect().top / win.innerHeight
    if (top < 0.7 && !playing) {
      playing = true
      play()
    } else if (top > 0.85 && playing) {
      playing = false
      reset()
    }
  }
  win.addEventListener('scroll', check, { passive: true })
  destroyRef.onDestroy(() => win.removeEventListener('scroll', check))
  check()
  return true
}
