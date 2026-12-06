import { useEffect, useRef, useState } from 'react'
import Split from './Split.jsx'
import watchOnScreen from '../useOnScreen.js'
import { isLite } from '../perf.js'

const REDUCE = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const S2 = Math.SQRT1_2

// Single-qubit gates as rotations of the Bloch vector: axis + angle.
const GATES = [
  { k: 'X', axis: [1, 0, 0], ang: Math.PI, tip: 'Bit flip: π about x' },
  { k: 'Y', axis: [0, 1, 0], ang: Math.PI, tip: 'π about y' },
  { k: 'Z', axis: [0, 0, 1], ang: Math.PI, tip: 'Phase flip: π about z' },
  { k: 'H', axis: [S2, 0, S2], ang: Math.PI, tip: 'Hadamard: into superposition' },
  { k: 'S', axis: [0, 0, 1], ang: Math.PI / 2, tip: 'π/2 phase' },
  { k: 'T', axis: [0, 0, 1], ang: Math.PI / 4, tip: 'π/4 phase' },
]

const rot = (v, a, t) => {
  // Rodrigues rotation of v about unit axis a by angle t
  const c = Math.cos(t), s = Math.sin(t)
  const d = a[0] * v[0] + a[1] * v[1] + a[2] * v[2]
  const cr = [a[1] * v[2] - a[2] * v[1], a[2] * v[0] - a[0] * v[2], a[0] * v[1] - a[1] * v[0]]
  return [0, 1, 2].map(i => v[i] * c + cr[i] * s + a[i] * d * (1 - c))
}
const toAngles = v => {
  const z = Math.max(-1, Math.min(1, v[2]))
  const th = Math.acos(z)
  let ph = Math.atan2(v[1], v[0])
  if (ph < 0) ph += 2 * Math.PI
  if (ph > 2 * Math.PI - 1e-3) ph = 0
  return [th, Math.sin(th) < 1e-6 ? 0 : ph]
}
const fromAngles = (th, ph) => [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)]
const f2 = x => (Math.abs(x) < 0.005 ? '0.00' : x.toFixed(2))

export default function BlochLab() {
  const cvs = useRef(null)
  const st = useRef({ v: [0, 0, 1], yaw: -0.6, pitch: 0.38, anim: null, trail: [], drag: null, idle: 0 })
  const [vec, setVec] = useState([0, 0, 1])
  const [hist, setHist] = useState({ n: 0, z: 0 })
  const [last, setLast] = useState('')

  useEffect(() => {
    const cv = cvs.current, cx = cv.getContext('2d'), s = st.current
    let W = 0, H = 0, raf = 0, lastPush = 0, on = true
    const parts = Array.from({ length: 140 }, (_, i) => ({ a: (i * 2.399) % 6.283, r: 0.04 + ((i * 37) % 100) / 900, z: ((i * 53) % 100) / 100 - 0.5, sp: 0.4 + ((i * 17) % 10) / 10 }))

    function size() {
      const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, isLite() ? 1 : 2)
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const proj = (p, R) => {
      // camera: yaw about z, then pitch about x; screen y up = z
      const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), cp = Math.cos(s.pitch), sp = Math.sin(s.pitch)
      const x1 = p[0] * cy - p[1] * sy, y1 = p[0] * sy + p[1] * cy
      const depth = y1 * cp - p[2] * sp, up = y1 * sp + p[2] * cp
      return [W / 2 + x1 * R, H / 2 - up * R, depth]
    }

    function frame(now) {
      const t = now / 1000
      if (s.anim) {
        const p = Math.min(1, (now - s.anim.t0) / s.anim.ms), e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2
        s.v = s.anim.to ? lerpSphere(s.anim.from, s.anim.to, e) : rot(s.anim.from, s.anim.axis, s.anim.ang * e)
        if (p >= 1) { s.v = s.anim.to || rot(s.anim.from, s.anim.axis, s.anim.ang); s.anim = null; setVec([...s.v]) }
      }
      if (!s.drag && !REDUCE) { s.idle += 1; if (s.idle > 90) s.yaw += 0.0025 }
      if (now - lastPush > 30) { s.trail.push([...s.v]); if (s.trail.length > 60) s.trail.shift(); lastPush = now }

      cx.clearRect(0, 0, W, H)
      const R = Math.min(W, H) * (W < 520 ? 0.32 : 0.36)
      // halo
      const g = cx.createRadialGradient(W / 2, H / 2, R * 0.2, W / 2, H / 2, R * 1.5)
      g.addColorStop(0, 'rgba(77,243,255,.10)'); g.addColorStop(0.6, 'rgba(138,107,255,.05)'); g.addColorStop(1, 'rgba(0,0,0,0)')
      cx.fillStyle = g; cx.fillRect(0, 0, W, H)
      // sphere outline
      cx.strokeStyle = 'rgba(160,200,255,.25)'; cx.lineWidth = 1
      cx.beginPath(); cx.arc(W / 2, H / 2, R, 0, 7); cx.stroke()
      // lat/long dots, depth shaded
      for (let la = -60; la <= 60; la += 30) for (let lo = 0; lo < 360; lo += 6) dot(fromAngles((90 - la) * Math.PI / 180, lo * Math.PI / 180), la === 0 ? 1.4 : 0.9, la === 0)
      for (let lo = 0; lo < 180; lo += 30) for (let la = 0; la < 360; la += 6) dot(fromAngles(la * Math.PI / 180, lo * Math.PI / 180), 0.9, false)
      function dot(p, r, eq) {
        const [x, y, d] = proj(p, R), a = d < 0 ? 0.55 : 0.12
        cx.fillStyle = eq ? `rgba(77,243,255,${a})` : `rgba(160,200,255,${a * 0.7})`
        cx.fillRect(x - r / 2, y - r / 2, r, r)
      }
      // axes
      const ax = [[[0, 0, 1.25], '|0⟩'], [[0, 0, -1.25], '|1⟩'], [[1.25, 0, 0], '+x'], [[0, 1.25, 0], '+y']]
      cx.font = '500 12px "JetBrains Mono",monospace'; cx.textAlign = 'center'
      for (const [p, l] of ax) {
        const [x, y] = proj(p, R), [ox, oy] = proj(p.map(c => -c * 0.8), R)
        cx.strokeStyle = 'rgba(160,200,255,.18)'; cx.setLineDash([3, 5]); cx.beginPath(); cx.moveTo(ox, oy); cx.lineTo(x, y); cx.stroke(); cx.setLineDash([])
        cx.fillStyle = l.startsWith('|') ? '#e8f1ff' : '#5b6785'; cx.fillText(l, x, y + (p[2] < 0 ? 16 : -8))
      }
      // trail
      cx.globalCompositeOperation = 'lighter'
      s.trail.forEach((p, i) => {
        const [x, y] = proj(p, R), a = i / s.trail.length
        cx.fillStyle = `rgba(255,46,126,${a * 0.5})`; cx.beginPath(); cx.arc(x, y, 1 + a * 2.5, 0, 7); cx.fill()
      })
      // probability cloud around the tip
      const [tx, ty, td] = proj(s.v, R)
      for (const q of parts) {
        const ang = q.a + t * q.sp, rr = q.r * R * (1 + 0.2 * Math.sin(t * 2 + q.z * 9))
        cx.fillStyle = `rgba(77,243,255,${0.25 + 0.25 * Math.sin(t * 3 + q.a)})`
        cx.fillRect(tx + Math.cos(ang) * rr - 1, ty + Math.sin(ang) * rr * 0.6 + q.z * 10 - 1, 2, 2)
      }
      cx.globalCompositeOperation = 'source-over'
      // projection onto equator
      const [px, py] = proj([s.v[0], s.v[1], 0], R), [cx0, cy0] = proj([0, 0, 0], R)
      cx.strokeStyle = 'rgba(255,255,255,.25)'; cx.setLineDash([2, 4])
      cx.beginPath(); cx.moveTo(tx, ty); cx.lineTo(px, py); cx.lineTo(cx0, cy0); cx.stroke(); cx.setLineDash([])
      // state vector
      const lg = cx.createLinearGradient(cx0, cy0, tx, ty)
      lg.addColorStop(0, 'rgba(77,243,255,.9)'); lg.addColorStop(1, '#ff2e7e')
      cx.strokeStyle = lg; cx.lineWidth = 3; cx.lineCap = 'round'
      cx.shadowColor = '#ff2e7e'; cx.shadowBlur = 18
      cx.beginPath(); cx.moveTo(cx0, cy0); cx.lineTo(tx, ty); cx.stroke()
      cx.fillStyle = '#ff2e7e'; cx.beginPath(); cx.arc(tx, ty, td < 0 ? 7 : 5, 0, 7); cx.fill()
      cx.shadowBlur = 0
      cx.fillStyle = '#e8f1ff'; cx.beginPath(); cx.arc(cx0, cy0, 3, 0, 7); cx.fill()
      if ((!REDUCE || s.anim) && on && !document.hidden) raf = requestAnimationFrame(frame)
    }
    function lerpSphere(a, b, e) {
      const v = a.map((c, i) => c + (b[i] - c) * e), n = Math.hypot(...v) || 1
      return v.map(c => c / n)
    }
    s.kick = () => { cancelAnimationFrame(raf); if (on && !document.hidden) raf = requestAnimationFrame(frame) }
    const unwatch = watchOnScreen(cv, v => { on = v; s.kick() })
    const onPerf = () => { size(); s.kick() }
    document.addEventListener('visibilitychange', s.kick)
    addEventListener('qa:perf', onPerf)

    const down = e => { s.drag = { x: e.clientX, y: e.clientY, yaw: s.yaw, pitch: s.pitch }; s.idle = 0; cv.setPointerCapture(e.pointerId) }
    const move = e => {
      if (!s.drag) return
      s.yaw = s.drag.yaw - (e.clientX - s.drag.x) * 0.008
      s.pitch = Math.max(-1.2, Math.min(1.2, s.drag.pitch + (e.clientY - s.drag.y) * 0.006))
      if (REDUCE) s.kick()
    }
    const up = () => { s.drag = null }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move)
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
    const ro = new ResizeObserver(() => { size(); s.kick() })
    ro.observe(cv)
    size(); raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); unwatch(); document.removeEventListener('visibilitychange', s.kick); removeEventListener('qa:perf', onPerf); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up) }
  }, [])

  const s = st.current
  function apply(gt) {
    if (s.anim) return
    s.anim = { from: [...s.v], axis: gt.axis, ang: gt.ang, t0: performance.now(), ms: REDUCE ? 1 : 700 }
    setLast(gt.k); setHist({ n: 0, z: 0 }); s.kick?.()
  }
  function setAngles(th, ph) {
    s.anim = null; s.v = fromAngles(th, ph); setVec([...s.v]); setHist({ n: 0, z: 0 }); s.kick?.()
  }
  function measure() {
    if (s.anim) return
    const p0 = (1 + s.v[2]) / 2, r = Math.random() < p0
    s.anim = { from: [...s.v], to: [0, 0, r ? 1 : -1], t0: performance.now(), ms: REDUCE ? 1 : 500 }
    setHist(h => ({ n: h.n + 1, z: h.z + (r ? 1 : 0) })); setLast(r ? 'M → |0⟩' : 'M → |1⟩'); s.kick?.()
  }
  function shots() {
    const p0 = (1 + s.v[2]) / 2
    let z = 0
    for (let i = 0; i < 1000; i++) if (Math.random() < p0) z++
    setHist(h => ({ n: h.n + 1000, z: h.z + z })); setLast('1000 shots')
  }
  function reset() { setAngles(0, 0); setLast('') }

  const [th, ph] = toAngles(vec)
  const a = Math.cos(th / 2), b = Math.sin(th / 2)
  const br = b * Math.cos(ph), bi = b * Math.sin(ph)
  const p0 = a * a, p1 = 1 - p0
  const m0 = hist.n ? hist.z / hist.n : 0

  return (
    <section className="band pt0" id="lab">
      <div className="wrap">
        <div className="head" data-r>
          <div><span className="tag">// quantum state lab</span><h2><Split text="Play with a qubit before you meet the swarm" /></h2></div>
          <p>Each agent in a swarm is a candidate, like an amplitude on this sphere. Apply gates, drag to rotate, then measure and watch the state collapse.</p>
        </div>
        <div className="lab">
          <div className="sphere glass" data-r>
            <canvas ref={cvs} aria-label="Interactive Bloch sphere. Drag to rotate the view." />
            <span className="vlabel top">drag to rotate{last && ` · last: ${last}`}</span>
          </div>
          <div className="labside" data-r style={{ '--d': '.1s' }}>
            <div className="glass card eq">
              <span className="k">state vector</span>
              <div className="ket">|ψ⟩ = <b>{f2(a)}</b>|0⟩ + (<b>{f2(br)}</b>{bi < 0 ? ' − ' : ' + '}<b>{f2(Math.abs(bi))}</b>i)|1⟩</div>
              <div className="angles"><span>θ = {(th / Math.PI).toFixed(2)}π</span><span>φ = {(ph / Math.PI).toFixed(2)}π</span></div>
              <div className="probs">
                <div><span>P(|0⟩)</span><div className="pbar"><i style={{ width: `${p0 * 100}%` }} /></div><b>{(p0 * 100).toFixed(1)}%</b></div>
                <div><span>P(|1⟩)</span><div className="pbar p1"><i style={{ width: `${p1 * 100}%` }} /></div><b>{(p1 * 100).toFixed(1)}%</b></div>
              </div>
            </div>
            <div className="glass card">
              <span className="k">gates</span>
              <div className="gates">
                {GATES.map(gt => <button key={gt.k} type="button" className="gate" title={gt.tip} aria-label={`${gt.k} gate: ${gt.tip}`} onClick={() => apply(gt)}>{gt.k}</button>)}
              </div>
              <div className="sliders">
                <label htmlFor="th">θ polar <input id="th" type="range" min="0" max="3.1416" step="0.01" value={th} onChange={e => setAngles(+e.target.value, ph)} /></label>
                <label htmlFor="ph">φ phase <input id="ph" type="range" min="0" max="6.2832" step="0.01" value={ph} onChange={e => setAngles(th, +e.target.value)} /></label>
              </div>
              <div className="cta left">
                <button type="button" className="btn glow sm" onClick={measure}>Measure</button>
                <button type="button" className="btn sm" onClick={shots}>Run 1000 shots</button>
                <button type="button" className="btn sm" onClick={reset}>Reset</button>
              </div>
              <p className="note">{hist.n ? `${hist.n} measurements · |0⟩ ${(m0 * 100).toFixed(1)}% · |1⟩ ${((1 - m0) * 100).toFixed(1)}% (expected ${(p0 * 100).toFixed(1)}% / ${(p1 * 100).toFixed(1)}%)` : 'Measurements land here. Try H, then run 1000 shots.'}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
