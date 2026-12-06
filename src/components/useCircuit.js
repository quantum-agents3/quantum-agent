import { useEffect } from 'react'
import watchOnScreen from '../useOnScreen.js'
import { isLite } from '../perf.js'

const N = 6
const GATES = ['H', 'Plan', 'Tool', 'Check', 'Vote']
const STRENGTH = [0.35, 1, 0.45, 0.25, 0.55, 0.3]

// Draws the hero circuit on a canvas and animates it until unmount.
export default function useCircuit(ref) {
  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const cx = cv.getContext('2d')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const t0 = performance.now()
    let W = 0, H = 0, raf = 0, on = true

    // roundRect is missing in older Safari/Firefox, so fall back to arcTo
    const rr = (x, y, w, h, r) => {
      cx.beginPath()
      if (cx.roundRect) { cx.roundRect(x, y, w, h, r); return }
      cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r)
      cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath()
    }

    function frame(now) {
      const t = (now - t0) / 1000
      cx.clearRect(0, 0, W, H)
      const narrow = W < 560
      const L = narrow ? 18 : 40
      const mx = W - (narrow ? 96 : 170)
      const top = 42 + H * 0.1, bot = H * (narrow ? 0.8 : 0.85)
      const gap = (bot - top) / (N - 1), my = (top + bot) / 2
      const gx = k => L + (mx - L) * (0.12 + k * 0.19)

      for (let i = 0; i < N; i++) {
        const y = top + i * gap
        cx.strokeStyle = 'rgba(110,170,255,.28)'; cx.lineWidth = 1.5
        cx.beginPath(); cx.moveTo(L, y); cx.lineTo(gx(4) + 20, y)
        cx.bezierCurveTo(mx - 30, y, mx - 50, my, mx, my); cx.stroke()
        if (!narrow) {
          cx.fillStyle = '#5b6785'; cx.font = '400 12px "JetBrains Mono",monospace'; cx.textAlign = 'left'
          cx.fillText(`a${i + 1}`, L - 28, y + 4)
        }
      }

      const hot = new Set()
      cx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < N; i++) {
        const y = top + i * gap, sp = 0.11 + 0.02 * i
        for (let j = 0; j < 2; j++) {
          const p = (t * sp + j * 0.5 + i * 0.13) % 1
          const x = L + (gx(4) + 20 - L) * p
          for (let k = 0; k < GATES.length; k++) if (Math.abs(x - gx(k)) < 22) hot.add(`${k}-${i}`)
          for (let q = 1; q < 7; q++) {
            const tx = x - q * 7
            if (tx < L) break
            cx.fillStyle = i === 1 ? `rgba(255,46,126,${0.16 * (1 - q / 7)})` : `rgba(77,243,255,${0.14 * (1 - q / 7)})`
            cx.beginPath(); cx.arc(tx, y, 2.6, 0, 7); cx.fill()
          }
          const fade = p > 0.78 ? Math.max(0, 1 - ((p - 0.78) / 0.22) * (1 - STRENGTH[i])) : 1
          const r = 3 + 4 * STRENGTH[i]
          const col = i === 1 ? '255,46,126' : '77,243,255'
          const g = cx.createRadialGradient(x, y, 0, x, y, r * 3)
          g.addColorStop(0, `rgba(${col},${0.95 * fade})`); g.addColorStop(1, `rgba(${col},0)`)
          cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r * 3, 0, 7); cx.fill()
        }
      }

      cx.globalCompositeOperation = 'source-over'
      const gs = narrow ? 24 : 34
      GATES.forEach((label, k) => {
        if (narrow && k % 2 === 1) return
        const x = gx(k)
        for (let i = 0; i < N; i++) {
          if (k !== 0 && (i + k) % 3 === 0) continue
          const y = top + i * gap, pad = k ? 6 : 0
          rr(x - gs / 2 - pad, y - gs / 2, gs + pad * 2, gs, 8)
          const on = hot.has(`${k}-${i}`)
          if (on) { cx.shadowColor = i === 1 || k === 4 ? '#ff2e7e' : '#4df3ff'; cx.shadowBlur = 16 }
          cx.fillStyle = on ? 'rgba(20,40,70,.95)' : 'rgba(10,16,34,.92)'; cx.fill(); cx.strokeStyle = k === 4 ? `rgba(255,46,126,${on ? 1 : 0.55})` : `rgba(77,243,255,${on ? 1 : 0.45})`; cx.lineWidth = on ? 1.5 : 1; cx.stroke()
          cx.shadowBlur = 0
          cx.fillStyle = '#e8f1ff'; cx.font = `500 ${narrow ? 10 : 11}px "JetBrains Mono",monospace`; cx.textAlign = 'center'
          cx.fillText(label, x, y + 4)
        }
        if (k === 3 && !narrow) {
          cx.strokeStyle = 'rgba(77,243,255,.4)'; cx.lineWidth = 1
          cx.beginPath(); cx.moveTo(x + gs / 2 + 14, top + gap); cx.lineTo(x + gs / 2 + 14, top + 4 * gap); cx.stroke()
        }
      })

      const mw = narrow ? 72 : 130, mh = narrow ? 64 : 110, mL = mx + 6, mT = my - mh / 2
      const halo = cx.createRadialGradient(mL + mw / 2, my, 0, mL + mw / 2, my, mw)
      halo.addColorStop(0, 'rgba(255,46,126,.22)'); halo.addColorStop(1, 'rgba(255,46,126,0)')
      cx.fillStyle = halo; cx.fillRect(mL - mw / 2, my - mw, mw * 2, mw * 2)
      rr(mL, mT, mw, mh, 14); cx.fillStyle = 'rgba(10,16,34,.95)'; cx.fill(); cx.strokeStyle = 'rgba(255,46,126,.7)'; cx.lineWidth = 1.2; cx.stroke()
      const ccx = mL + mw / 2, ccy = mT + mh * 0.72, rad = mw * 0.34
      cx.strokeStyle = 'rgba(110,170,255,.3)'; cx.lineWidth = 3; cx.beginPath(); cx.arc(ccx, ccy, rad, Math.PI, 0); cx.stroke()
      const ang = Math.PI + Math.PI * (0.74 + 0.18 * Math.sin(t * 1.3) * Math.exp(-(t % 6) / 2))
      cx.strokeStyle = '#ff2e7e'; cx.lineWidth = 4; cx.lineCap = 'round'
      cx.beginPath(); cx.moveTo(ccx, ccy); cx.lineTo(ccx + Math.cos(ang) * rad, ccy + Math.sin(ang) * rad); cx.stroke()
      cx.fillStyle = '#ff2e7e'; cx.beginPath(); cx.arc(ccx, ccy, 5, 0, 7); cx.fill()
      if (!narrow) {
        cx.fillStyle = '#ff7aab'; cx.font = '500 11px "JetBrains Mono",monospace'; cx.textAlign = 'center'
        cx.fillText(`p = ${(0.86 + 0.06 * Math.sin(t * 0.7)).toFixed(3)}`, ccx, mT + mh + 18)
        cx.fillStyle = '#e8f1ff'; cx.font = '500 12px "JetBrains Mono",monospace'
        cx.fillText('|answer⟩', ccx, mT + 22)
      }
      if (!reduce && on && !document.hidden) raf = requestAnimationFrame(frame)
    }

    function size() {
      const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, isLite() ? 1 : 2)
      W = r.width; H = r.height
      cv.width = W * dpr; cv.height = H * dpr
      cx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (reduce) frame(t0 + 4200)
    }

    const ro = new ResizeObserver(size)
    ro.observe(cv)
    size()
    const kick = () => { cancelAnimationFrame(raf); if (!reduce && on && !document.hidden) raf = requestAnimationFrame(frame) }
    const unwatch = watchOnScreen(cv, v => { on = v; kick() })
    const onPerf = () => { size(); kick() }
    document.addEventListener('visibilitychange', kick)
    addEventListener('qa:perf', onPerf)
    return () => { ro.disconnect(); cancelAnimationFrame(raf); unwatch(); document.removeEventListener('visibilitychange', kick); removeEventListener('qa:perf', onPerf) }
  }, [ref])
}
