// Calls onChange(true/false) as the element enters or leaves the viewport, so canvases stop drawing off screen.
export default function watchOnScreen(el, onChange) {
  if (typeof IntersectionObserver === 'undefined') { onChange(true); return () => {} }
  const io = new IntersectionObserver(([e]) => onChange(e.isIntersecting), { rootMargin: '100px 0px' })
  io.observe(el)
  return () => io.disconnect()
}
