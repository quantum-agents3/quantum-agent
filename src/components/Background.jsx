import { useEffect, useRef } from 'react'

// Fixed full-page particle field: drifting nodes that link up near each other and lean toward the pointer.
export default function Background() {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current
    const cx = cv.getContext('2d')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const touch = matchMedia('(hover: none)').matches
    let W = 0, H = 0, raf = 0, pts = [], lastW = 0
    const mouse = { x: -9999, y: -9999 }
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

    function size() {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      W = innerWidth; H = innerHeight
      cv.width = W * dpr; cv.height = H * dpr
      cx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // Mobile URL bars change the height on scroll: only re-seed when the width really changes.
      if (Math.abs(W - lastW) < 40 && pts.length) { if (reduce) draw(0); return }
      lastW = W
      const n = Math.round(Math.min(110, (W * H) / 14000))
      pts = Array.from({ length: n }, () => ({
        x: rnd() * W, y: rnd() * H,
        vx: (rnd() - 0.5) * 0.25, vy: (rnd() - 0.5) * 0.25,
        r: 0.6 + rnd() * 1.6, hot: rnd() < 0.08, ph: rnd() * 6.28,
      }))
      if (reduce) draw(0)
    }

    function draw(t) {
      cx.clearRect(0, 0, W, H)
      const link = Math.min(150, W / 7)
      for (const p of pts) {
        if (!reduce) {
          const dx = mouse.x - p.x, dy = mouse.y - p.y, d2 = dx * dx + dy * dy
          if (d2 < 40000) { p.vx += dx * 0.00002; p.vy += dy * 0.00002 }
          p.vx *= 0.995; p.vy *= 0.995
          p.x += p.vx; p.y += p.vy
          if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20
          if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20
        }
      }
      cx.lineWidth = 1
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i]
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy)
          if (d < link) {
            cx.strokeStyle = `rgba(110,170,255,${(1 - d / link) * 0.22})`
            cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke()
          }
        }
        const md = Math.hypot(mouse.x - a.x, mouse.y - a.y)
        if (md < 180) {
          cx.strokeStyle = `rgba(77,243,255,${(1 - md / 180) * 0.45})`
          cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(mouse.x, mouse.y); cx.stroke()
        }
      }
      for (const p of pts) {
        const tw = 0.6 + 0.4 * Math.sin(t / 900 + p.ph)
        cx.fillStyle = p.hot ? `rgba(255,46,126,${tw})` : `rgba(160,220,255,${0.5 + tw * 0.4})`
        cx.beginPath(); cx.arc(p.x, p.y, p.hot ? p.r + 1 : p.r, 0, 7); cx.fill()
        if (p.hot) {
          cx.fillStyle = `rgba(255,46,126,${0.12 * tw})`
          cx.beginPath(); cx.arc(p.x, p.y, 10, 0, 7); cx.fill()
        }
      }
    }

    const loop = t => { draw(t); raf = requestAnimationFrame(loop) }
    const onMove = e => { if (touch || e.pointerType === 'touch') return; mouse.x = e.clientX; mouse.y = e.clientY }
    const onLeave = () => { mouse.x = mouse.y = -9999 }
    const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden && !reduce) raf = requestAnimationFrame(loop) }

    size()
    addEventListener('resize', size)
    addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    document.addEventListener('visibilitychange', onVis)
    if (!reduce) raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('resize', size)
      removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return (
    <div className="bg" aria-hidden="true">
      <div className="orb o1" />
      <div className="orb o2" />
      <div className="orb o3" />
      <div className="gridbg" />
      <canvas ref={ref} />
      <div className="noise" />
    </div>
  )
}
