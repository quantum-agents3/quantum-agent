import { useEffect, useRef } from 'react'

// Glow ring that trails the pointer on mouse devices; grows over interactive elements.
export default function Cursor() {
  const ring = useRef(null)
  const dot = useRef(null)
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = ring.current, d = dot.current
    let x = -100, y = -100, rx = -100, ry = -100, raf = 0, big = false
    const move = e => {
      x = e.clientX; y = e.clientY
      big = !!e.target.closest?.('a,button,input,textarea,[role=tab],canvas,label')
      r.style.opacity = d.style.opacity = '1'
    }
    const leave = () => { r.style.opacity = d.style.opacity = '0' }
    const loop = () => {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18
      r.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%) scale(${big ? 1.8 : 1})`
      d.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`
      raf = requestAnimationFrame(loop)
    }
    addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', leave)
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave) }
  }, [])
  return <><div ref={ring} className="cring" aria-hidden="true" /><div ref={dot} className="cdot" aria-hidden="true" /></>
}
