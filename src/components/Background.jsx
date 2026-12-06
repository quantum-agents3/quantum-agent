import { useEffect, useRef } from 'react'
import { isLite } from '../perf.js'

// Fixed full-page particle field: drifting nodes that link up near each other and lean toward the pointer.
export default function Background() {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current
    const cx = cv.getContext('2d')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const touch = matchMedia('(hover: none)').matches
    let W = 0, H = 0, raf = 0, pts = [], lastW = 0, tick = 0
    const mouse = { x: -9999, y: -9999 }
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

    function size() {
      const lite = isLite()
      const dpr = Math.min(devicePixelRatio || 1, lite ? 1 : 1.5)
      W = innerWidth; H = innerHeight
      cv.width = W * dpr; cv.height = H * dpr
      cx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // Mobile URL bars change the height on scroll: only re-seed when the width really changes.
      if (Math.abs(W - lastW) < 40 && pts.length) { if (reduce) draw(0); return }
      lastW = W
      const n = Math.round(Math.min(lite ? 40 : 80, (W * H) / (lite ? 26000 : 18000)))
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
      const light = document.documentElement.dataset.theme === 'light'
      const lineRGB = light ? '40,80,170' : '110,170,255'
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
      // Lines are grouped into 4 opacity buckets so each frame needs 5 strokes, not hundreds.
      cx.lineWidth = 1
      const link2 = link * link
      const buckets = [new Path2D(), new Path2D(), new Path2D(), new Path2D()]
      const near = new Path2D()
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i]
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy
          if (d2 < link2) {
            const q = Math.min(3, Math.floor((1 - Math.sqrt(d2) / link) * 4))
            buckets[q].moveTo(a.x, a.y); buckets[q].lineTo(b.x, b.y)
          }
        }
        const mx = mouse.x - a.x, my = mouse.y - a.y
        if (mx * mx + my * my < 32400) { near.moveTo(a.x, a.y); near.lineTo(mouse.x, mouse.y) }
      }
      buckets.forEach((path, q) => { cx.strokeStyle = `rgba(${lineRGB},${((q + 0.5) / 4) * (light ? 0.3 : 0.22)})`; cx.stroke(path) })
      cx.strokeStyle = light ? 'rgba(8,145,178,.3)' : 'rgba(77,243,255,.22)'; cx.stroke(near)
      for (const p of pts) {
        const tw = 0.6 + 0.4 * Math.sin(t / 900 + p.ph)
        cx.fillStyle = p.hot ? `rgba(255,46,126,${tw})` : light ? `rgba(40,80,170,${0.3 + tw * 0.3})` : `rgba(160,220,255,${0.5 + tw * 0.4})`
        cx.beginPath(); cx.arc(p.x, p.y, p.hot ? p.r + 1 : p.r, 0, 7); cx.fill()
        if (p.hot) {
          cx.fillStyle = `rgba(255,46,126,${0.12 * tw})`
          cx.beginPath(); cx.arc(p.x, p.y, 10, 0, 7); cx.fill()
        }
      }
    }

    // lite mode draws every other frame (30 fps) to leave headroom for scrolling
    const loop = t => { if (!isLite() || ++tick % 2) draw(t); raf = requestAnimationFrame(loop) }
    const onPerf = () => { lastW = 0; size() }
    const onTheme = () => { if (reduce) draw(0) }
    const onMove = e => { if (touch || e.pointerType === 'touch') return; mouse.x = e.clientX; mouse.y = e.clientY }
    const onLeave = () => { mouse.x = mouse.y = -9999 }
    const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden && !reduce) raf = requestAnimationFrame(loop) }

    size()
    addEventListener('resize', size)
    addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    document.addEventListener('visibilitychange', onVis)
    addEventListener('qa:perf', onPerf)
    addEventListener('qa:theme', onTheme)
    if (!reduce) raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('resize', size)
      removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVis)
      removeEventListener('qa:perf', onPerf)
      removeEventListener('qa:theme', onTheme)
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
