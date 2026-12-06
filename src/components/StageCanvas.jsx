import { useEffect, useRef } from 'react'
import watchOnScreen from '../useOnScreen.js'
import { isLite } from '../perf.js'

const REDUCE = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

// Three mathematical animations for the "How it works" stages, cross-faded by `stage`.
export default function StageCanvas({ stage }) {
  const ref = useRef(null)
  const stageRef = useRef(stage)
  useEffect(() => { stageRef.current = stage }, [stage])

  useEffect(() => {
    const cv = ref.current, cx = cv.getContext('2d')
    let W = 0, H = 0, raf = 0, on = true
    const mix = [1, 0, 0]
    const parts = Array.from({ length: 90 }, (_, i) => ({ path: i % 7, p: (i * 0.137) % 1, sp: 0.0025 + ((i * 13) % 10) / 4000 }))

    function size() {
      const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, isLite() ? 1 : 2)
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const bez = (t, a, b, c, d) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d }

    function superposition(t, A) {
      const sx = W * 0.14, sy = H / 2, ex = W * 0.86, n = 7
      const ys = Array.from({ length: n }, (_, i) => H * 0.16 + (i * H * 0.68) / (n - 1))
      cx.globalAlpha = A
      ys.forEach(y => {
        cx.strokeStyle = 'rgba(77,243,255,.16)'; cx.lineWidth = 1.2
        cx.beginPath(); cx.moveTo(sx, sy); cx.bezierCurveTo(W * 0.45, sy, W * 0.5, y, ex, y); cx.stroke()
      })
      cx.globalCompositeOperation = 'lighter'
      for (const q of parts) {
        if (!REDUCE) q.p = (q.p + q.sp) % 1
        const y = ys[q.path]
        for (let k = 0; k < 6; k++) {
          const tt = Math.max(0, q.p - k * 0.012)
          const x = bez(tt, sx, W * 0.45, W * 0.5, ex), yy = bez(tt, sy, sy, y, y)
          cx.fillStyle = q.path === 2 ? `rgba(255,46,126,${0.7 - k * 0.11})` : `rgba(77,243,255,${0.6 - k * 0.1})`
          cx.beginPath(); cx.arc(x, yy, 2.4 - k * 0.3, 0, 7); cx.fill()
        }
      }
      ys.forEach((y, i) => {
        const pulse = 0.5 + 0.5 * Math.sin(t * 2 + i)
        const g = cx.createRadialGradient(ex, y, 0, ex, y, 18)
        g.addColorStop(0, i === 2 ? `rgba(255,46,126,${0.5 + pulse * 0.4})` : `rgba(77,243,255,${0.3 + pulse * 0.4})`); g.addColorStop(1, 'rgba(0,0,0,0)')
        cx.fillStyle = g; cx.beginPath(); cx.arc(ex, y, 18, 0, 7); cx.fill()
      })
      const g = cx.createRadialGradient(sx, sy, 0, sx, sy, 50)
      g.addColorStop(0, 'rgba(77,243,255,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)')
      cx.fillStyle = g; cx.beginPath(); cx.arc(sx, sy, 50, 0, 7); cx.fill()
      cx.globalCompositeOperation = 'source-over'
      cx.fillStyle = '#0a1022'; cx.strokeStyle = '#4df3ff'; cx.lineWidth = 1.2
      cx.beginPath()
      if (cx.roundRect) cx.roundRect(sx - 22, sy - 22, 44, 44, 10)
      else cx.rect(sx - 22, sy - 22, 44, 44)
      cx.fill(); cx.stroke()
      cx.fillStyle = '#e8f1ff'; cx.font = '500 16px "JetBrains Mono",monospace'; cx.textAlign = 'center'; cx.fillText('H', sx, sy + 6)
      cx.fillStyle = '#5b6785'; cx.font = '12px "JetBrains Mono",monospace'
      cx.fillText('1 task → 7 branches', W / 2, H - 14)
      cx.globalAlpha = 1
    }

    function interference(t, A) {
      cx.globalAlpha = A
      const mid = H * 0.5, amp = H * 0.13, k = (Math.PI * 2 * 2.2) / W
      const dphi = Math.PI * (0.5 - 0.5 * Math.cos(t * 0.6))
      const wave = (x, ph) => Math.sin(k * x - t * 2.2 + ph)
      const draw = (fn, color, lw, off) => {
        cx.strokeStyle = color; cx.lineWidth = lw; cx.beginPath()
        for (let x = 0; x <= W; x += 3) { const y = off - fn(x) * amp; if (x) cx.lineTo(x, y); else cx.moveTo(x, y) }
        cx.stroke()
      }
      draw(x => wave(x, 0), 'rgba(77,243,255,.45)', 1.5, mid - amp * 1.1)
      draw(x => wave(x, dphi), 'rgba(138,107,255,.55)', 1.5, mid - amp * 1.1)
      const g = cx.createLinearGradient(0, 0, W, 0)
      g.addColorStop(0, '#4df3ff'); g.addColorStop(0.5, '#8a6bff'); g.addColorStop(1, '#ff2e7e')
      cx.shadowColor = '#ff2e7e'; cx.shadowBlur = 14
      draw(x => (wave(x, 0) + wave(x, dphi)) / 1.2, g, 3.5, mid + amp * 1.25)
      cx.shadowBlur = 0
      const env = Math.abs(2 * Math.cos(dphi / 2))
      cx.fillStyle = 'rgba(255,255,255,.06)'; cx.fillRect(W - 26, H * 0.18, 8, H * 0.64)
      const bh = (env / 2) * H * 0.64
      const bg = cx.createLinearGradient(0, H * 0.82 - bh, 0, H * 0.82)
      bg.addColorStop(0, '#ff2e7e'); bg.addColorStop(1, '#4df3ff')
      cx.fillStyle = bg; cx.fillRect(W - 26, H * 0.82 - bh, 8, bh)
      cx.font = '12px "JetBrains Mono",monospace'; cx.textAlign = 'left'; cx.fillStyle = '#8d9abb'
      cx.fillText(`Δφ = ${(dphi / Math.PI).toFixed(2)}π`, 16, 24)
      cx.textAlign = 'right'
      cx.fillText(`|A| = ${env.toFixed(2)}`, W - 36, 24)
      cx.textAlign = 'center'; cx.fillStyle = '#5b6785'
      cx.fillText(env > 1.4 ? 'in phase: plans reinforce' : env < 0.6 ? 'out of phase: plans cancel' : 'partial agreement', W / 2, H - 14)
      cx.globalAlpha = 1
    }

    function measurement(t, A) {
      cx.globalAlpha = A
      const n = 6, win = 2, cyc = (t % 7) / 7
      const p = Math.min(1, cyc / 0.75), e = p * p * (3 - 2 * p)
      const ws = Array.from({ length: n }, (_, i) => (i === win ? 1 / n + (0.92 - 1 / n) * e : (1 / n) * (1 - e) + (0.08 / (n - 1)) * e))
      const L = W * 0.1, R = W * 0.9, base = H * 0.78, top = H * 0.16, bw = ((R - L) / n) * 0.62
      cx.strokeStyle = 'rgba(160,200,255,.15)'; cx.lineWidth = 1
      for (let i = 0; i <= 4; i++) { const y = base - ((base - top) * i) / 4; cx.beginPath(); cx.moveTo(L, y); cx.lineTo(R, y); cx.stroke() }
      ws.forEach((w, i) => {
        const x = L + ((R - L) / n) * (i + 0.5) - bw / 2, h = (base - top) * w
        const g = cx.createLinearGradient(0, base - h, 0, base)
        if (i === win) { g.addColorStop(0, '#ff2e7e'); g.addColorStop(1, '#8a6bff') } else { g.addColorStop(0, '#4df3ff'); g.addColorStop(1, 'rgba(27,109,255,.4)') }
        cx.fillStyle = g
        if (i === win && cyc > 0.75) { cx.shadowColor = '#ff2e7e'; cx.shadowBlur = 30 * (1 - (cyc - 0.75) / 0.25) + 8 }
        cx.fillRect(x, base - h, bw, h); cx.shadowBlur = 0
        cx.fillStyle = '#5b6785'; cx.font = '11px "JetBrains Mono",monospace'; cx.textAlign = 'center'
        cx.fillText(`a${i + 1}`, x + bw / 2, base + 18)
        if (w > 0.12) { cx.fillStyle = '#e8f1ff'; cx.fillText(w.toFixed(2), x + bw / 2, base - h - 8) }
      })
      if (cyc > 0.75) {
        const q = (cyc - 0.75) / 0.25, x = L + ((R - L) / n) * (win + 0.5), y = base - (base - top) * ws[win]
        cx.globalCompositeOperation = 'lighter'
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * 6.283, r = q * 70
          cx.fillStyle = `rgba(255,46,126,${0.7 * (1 - q)})`
          cx.beginPath(); cx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6, 2.2, 0, 7); cx.fill()
        }
        cx.globalCompositeOperation = 'source-over'
      }
      cx.fillStyle = '#8d9abb'; cx.font = '12px "JetBrains Mono",monospace'; cx.textAlign = 'left'
      cx.fillText(`P(answer) = ${ws[win].toFixed(2)}`, 16, 24)
      cx.textAlign = 'center'; cx.fillStyle = '#5b6785'
      cx.fillText(cyc > 0.75 ? 'measured: state collapsed' : 'weights converging…', W / 2, H - 10)
      cx.globalAlpha = 1
    }

    const fns = [superposition, interference, measurement]
    function frame(now) {
      const t = now / 1000
      for (let i = 0; i < 3; i++) mix[i] += ((i === stageRef.current ? 1 : 0) - mix[i]) * (REDUCE ? 1 : 0.16)
      cx.clearRect(0, 0, W, H)
      fns.forEach((f, i) => { if (mix[i] > 0.01) f(REDUCE ? 4 : t, mix[i]) })
      if (on && !document.hidden) raf = requestAnimationFrame(frame)
    }
    const ro = new ResizeObserver(size)
    ro.observe(cv)
    size(); raf = requestAnimationFrame(frame)
    const onVis = () => { cancelAnimationFrame(raf); if (on && !document.hidden) raf = requestAnimationFrame(frame) }
    const unwatch = watchOnScreen(cv, v => { on = v; onVis() })
    document.addEventListener('visibilitychange', onVis)
    addEventListener('qa:perf', size)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); unwatch(); document.removeEventListener('visibilitychange', onVis); removeEventListener('qa:perf', size) }
  }, [])

  return <canvas ref={ref} className="stagecv" aria-hidden="true" />
}
