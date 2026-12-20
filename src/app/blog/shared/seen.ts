// Calls run once, when the element first scrolls into view.
// - motion is false when the reader asked for reduced motion.
// - Returns a function that stops watching.
// Browser only: call it from afterNextRender.
export function onceSeen(
  el: HTMLElement,
  run: (motion: boolean) => void,
  threshold = 0.25,
): () => void {
  const win = el.ownerDocument.defaultView
  if (!win || !('IntersectionObserver' in win)) {
    run(false)
    return () => undefined
  }
  const motion = !win.matchMedia('(prefers-reduced-motion: reduce)').matches
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer.disconnect()
      run(motion)
    },
    { threshold },
  )
  observer.observe(el)
  return () => observer.disconnect()
}
