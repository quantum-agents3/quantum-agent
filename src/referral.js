import qrcode from 'qrcode-generator'
import { X_HANDLE } from './site.js'
import { chainOf, normWallet } from '../api/_chains.js'

export { chainOf, normWallet }

export const EMAIL_OK = v => /^[^\s@]{1,64}@[^\s@]{1,189}\.[^\s@]{2,63}$/.test(v.trim())
export const WALLET_OK = v => chainOf(v) !== null
export const cleanX = v => String(v || '').trim()
  .replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0]
export const X_OK = v => /^[A-Za-z0-9_]{1,15}$/.test(cleanX(v))
export const shortWallet = w => `${w.slice(0, 6)}…${w.slice(-4)}`

const REF_KEY = 'qa-ref'
const PASS_KEY = 'qa-ea'
const REF = /^[a-hjkmnp-z2-9]{8}$/

// The code of whoever referred this visitor. The first link they arrived from wins.
export function readReferrer() {
  try {
    const fromUrl = new URLSearchParams(location.search).get('ref')?.toLowerCase()
    const saved = localStorage.getItem(REF_KEY)
    if (saved && REF.test(saved)) return saved
    if (fromUrl && REF.test(fromUrl)) { localStorage.setItem(REF_KEY, fromUrl); return fromUrl }
  } catch { /* storage blocked */ }
  return null
}

export function loadPass() {
  try {
    const p = JSON.parse(localStorage.getItem(PASS_KEY) || 'null')
    return p && REF.test(p.ref) ? p : null
  } catch { return null }
}
export function savePass(p) { try { localStorage.setItem(PASS_KEY, JSON.stringify(p)) } catch { /* ignore */ } }
export function clearPass() { try { localStorage.removeItem(PASS_KEY) } catch { /* ignore */ } }

export const refLink = ref => `${location.origin}/i/${ref}`

// Ready-to-post texts for X. Each stays well under 280 characters with the link.
export function shareTexts(ref) {
  const url = refLink(ref)
  const at = X_HANDLE ? `@${X_HANDLE}` : 'Quantum Agent'
  return [
    `I just joined the Quantum Agent early access ⚛️\n\nA swarm of AI agents works on one task at once, checks each other's work and collapses to the best answer.\n\nGet your spot with my link 👇\n${url}`,
    `One model, one guess. A swarm, every angle. 🧠⚛️\n\nI'm on the ${at} early access list. Grab your spot before it fills:\n${url}`,
    `My Quantum Agent pass is in ✅\n\nCode: ${ref.toUpperCase()}\n\nEarly access to multi-agent AI that shows its work 👇\n${url}`,
  ]
}

export const postUrl = text => `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`

const MONO = '"JetBrains Mono", ui-monospace, monospace'
const DISP = 'Unbounded, system-ui, sans-serif'
const BODY = 'Manrope, system-ui, sans-serif'

// Letter-spaced text (canvas letterSpacing is not in every browser yet).
function spaced(c, text, x, y, gap, align = 'left') {
  const widths = [...text].map(ch => c.measureText(ch).width)
  const total = widths.reduce((a, b) => a + b, 0) + gap * (text.length - 1)
  let px = align === 'right' ? x - total : x
  ;[...text].forEach((ch, i) => { c.fillText(ch, px, y); px += widths[i] + gap })
  return total
}

function grain(c, W, H) {
  const t = document.createElement('canvas')
  t.width = t.height = 160
  const tc = t.getContext('2d')
  const img = tc.createImageData(160, 160)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 10
  }
  tc.putImageData(img, 0, 0)
  c.fillStyle = c.createPattern(t, 'repeat')
  c.fillRect(0, 0, W, H)
}

// Fine banknote-style rosette.
function guilloche(c, cx, cy, R, A, lobes, lines, stroke) {
  c.save()
  c.strokeStyle = stroke
  c.lineWidth = 1
  for (let k = 0; k < lines; k++) {
    const ph = k / lines * Math.PI * 2 / lobes
    c.beginPath()
    for (let t = 0; t <= Math.PI * 2 + .01; t += Math.PI / 360) {
      const r = R + A * Math.sin(lobes * t + ph * lobes) + A * .35 * Math.sin((lobes * 2 + 1) * t)
      const x = cx + Math.cos(t + ph) * r, y = cy + Math.sin(t + ph) * r
      if (t === 0) c.moveTo(x, y)
      else c.lineTo(x, y)
    }
    c.stroke()
  }
  c.restore()
}

function qrCode(c, text, x, y, size) {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const n = qr.getModuleCount()
  const pad = 14
  c.fillStyle = '#f4f7ff'
  c.beginPath(); c.roundRect(x, y, size, size, 16); c.fill()
  const cell = (size - pad * 2) / n
  c.fillStyle = '#05060d'
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
    if (qr.isDark(r, q)) c.fillRect(x + pad + q * cell, y + pad + r * cell, Math.ceil(cell), Math.ceil(cell))
  }
}

// Draws the shareable pass (1200×675, the size X shows in full) onto a canvas.
export async function drawPass(canvas, { x, wallet, ref }) {
  const W = 1200, H = 675
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')
  try {
    await Promise.race([
      Promise.all([`700 80px ${DISP}`, `500 20px ${DISP}`, `500 18px ${MONO}`, `500 26px ${BODY}`].map(f => document.fonts.load(f))),
      new Promise(r => setTimeout(r, 2500)),
    ])
  } catch { /* fall back to system fonts */ }

  const card = new Path2D()
  card.roundRect(0, 0, W, H, 40)
  c.save()
  c.clip(card)

  // Base: deep ink with a diagonal light falloff
  const base = c.createLinearGradient(0, 0, W, H)
  base.addColorStop(0, '#0b0f22')
  base.addColorStop(.55, '#05060d')
  base.addColorStop(1, '#0a0614')
  c.fillStyle = base
  c.fillRect(0, 0, W, H)
  const glow = (gx, gy, r, color) => {
    const g = c.createRadialGradient(gx, gy, 0, gx, gy, r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'rgba(5,6,13,0)')
    c.fillStyle = g
    c.fillRect(0, 0, W, H)
  }
  glow(890, 300, 420, 'rgba(138,107,255,.30)')
  glow(60, 0, 520, 'rgba(77,243,255,.13)')
  glow(1200, 675, 460, 'rgba(255,46,126,.20)')

  // Guilloché behind the sphere and a faint one at the lower left
  const gg = c.createLinearGradient(640, 0, 1200, 675)
  gg.addColorStop(0, 'rgba(77,243,255,.11)')
  gg.addColorStop(.5, 'rgba(138,107,255,.09)')
  gg.addColorStop(1, 'rgba(255,46,126,.11)')
  guilloche(c, 890, 300, 246, 12, 12, 60, gg)
  guilloche(c, 890, 300, 330, 14, 14, 30, 'rgba(160,190,255,.05)')
  guilloche(c, 40, 700, 260, 18, 11, 26, 'rgba(160,190,255,.045)')

  // Holographic foil sweep
  c.globalCompositeOperation = 'screen'
  const foil = c.createLinearGradient(260, -40, 980, 720)
  foil.addColorStop(0, 'rgba(0,0,0,0)')
  foil.addColorStop(.36, 'rgba(77,243,255,.10)')
  foil.addColorStop(.46, 'rgba(255,255,255,.10)')
  foil.addColorStop(.54, 'rgba(255,122,171,.10)')
  foil.addColorStop(.64, 'rgba(138,107,255,.08)')
  foil.addColorStop(1, 'rgba(0,0,0,0)')
  c.fillStyle = foil
  c.fillRect(0, 0, W, H)
  c.globalCompositeOperation = 'source-over'
  grain(c, W, H)

  // Sphere: glass body, rim light and orbit
  const cx = 890, cy = 300, r = 168
  const body = c.createRadialGradient(cx - 60, cy - 70, 10, cx, cy, r)
  body.addColorStop(0, 'rgba(190,210,255,.22)')
  body.addColorStop(.6, 'rgba(60,70,140,.12)')
  body.addColorStop(1, 'rgba(10,12,30,.55)')
  c.fillStyle = body
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill()
  const rim = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r)
  rim.addColorStop(0, '#9ff8ff')
  rim.addColorStop(.5, 'rgba(232,241,255,.55)')
  rim.addColorStop(1, '#ff7aab')
  c.strokeStyle = rim
  c.lineWidth = 2.5
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke()
  c.strokeStyle = 'rgba(232,241,255,.22)'
  c.lineWidth = 1.2
  c.beginPath(); c.ellipse(cx, cy, r * .38, r, 0, 0, Math.PI * 2); c.stroke()
  // tilted orbit
  c.save()
  c.translate(cx, cy); c.rotate(-.2)
  const orb = c.createLinearGradient(-r, 0, r, 0)
  orb.addColorStop(0, 'rgba(77,243,255,.9)')
  orb.addColorStop(.5, 'rgba(138,107,255,.5)')
  orb.addColorStop(1, 'rgba(255,46,126,.9)')
  c.strokeStyle = orb
  c.lineWidth = 1.6
  c.beginPath(); c.ellipse(0, 0, r * 1.22, r * .34, 0, 0, Math.PI * 2); c.stroke()
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + .5
    const px = Math.cos(a) * r * 1.22, py = Math.sin(a) * r * .34
    c.fillStyle = i % 3 === 0 ? '#ff2e7e' : '#4df3ff'
    c.shadowColor = c.fillStyle
    c.shadowBlur = 18
    c.beginPath(); c.arc(px, py, i % 3 === 0 ? 5.5 : 4.5, 0, Math.PI * 2); c.fill()
  }
  c.restore()
  // specular highlight
  const spec = c.createRadialGradient(cx - 62, cy - 78, 0, cx - 62, cy - 78, 70)
  spec.addColorStop(0, 'rgba(255,255,255,.30)')
  spec.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = spec
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill()
  // state vector
  const tx = cx + r * .58, ty = cy - r * .72
  c.shadowColor = '#ff2e7e'; c.shadowBlur = 26
  c.strokeStyle = '#ff2e7e'; c.lineWidth = 5; c.lineCap = 'round'
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(tx, ty); c.stroke()
  c.fillStyle = '#ff4d93'
  c.beginPath(); c.arc(tx, ty, 11, 0, Math.PI * 2); c.fill()
  c.shadowBlur = 0
  c.fillStyle = '#fff'
  c.beginPath(); c.arc(tx - 3, ty - 3, 3.5, 0, Math.PI * 2); c.fill()
  c.beginPath(); c.arc(cx, cy, 5, 0, Math.PI * 2); c.fill()

  // Header: mark + wordmark
  c.save()
  c.translate(74, 70)
  c.strokeStyle = '#e8f1ff'; c.lineWidth = 2.4
  c.beginPath(); c.arc(17, 17, 15, 0, Math.PI * 2); c.stroke()
  c.globalAlpha = .55; c.lineWidth = 1.4
  c.beginPath(); c.ellipse(17, 17, 15, 5.6, 0, 0, Math.PI * 2); c.stroke()
  c.globalAlpha = 1
  c.strokeStyle = '#ff2e7e'; c.lineWidth = 3; c.lineCap = 'round'
  c.beginPath(); c.moveTo(17, 17); c.lineTo(26, 7); c.stroke()
  c.fillStyle = '#ff2e7e'; c.beginPath(); c.arc(26, 7, 3.4, 0, Math.PI * 2); c.fill()
  c.restore()
  c.fillStyle = '#e8f1ff'
  c.font = `500 20px ${DISP}`
  spaced(c, 'QUANTUM AGENT', 124, 95, 5)

  // Tier pill, top right
  c.font = `500 15px ${MONO}`
  const tier = 'GENESIS · EARLY ACCESS'
  const tw = [...tier].reduce((a, ch) => a + c.measureText(ch).width, 0) + 3 * (tier.length - 1)
  const pw = tw + 44, px0 = W - 74 - pw
  const pill = c.createLinearGradient(px0, 0, px0 + pw, 0)
  pill.addColorStop(0, '#4df3ff'); pill.addColorStop(.5, '#8a6bff'); pill.addColorStop(1, '#ff2e7e')
  c.fillStyle = 'rgba(255,255,255,.04)'
  c.beginPath(); c.roundRect(px0, 66, pw, 40, 20); c.fill()
  c.strokeStyle = pill; c.lineWidth = 1.5; c.stroke()
  c.fillStyle = '#e8f1ff'
  spaced(c, tier, px0 + 22, 91, 3)

  // Holder
  c.fillStyle = 'rgba(141,154,187,.9)'
  c.font = `500 15px ${MONO}`
  spaced(c, 'PASS HOLDER', 76, 236, 4)
  const handle = `@${x}`
  let size = 78
  c.font = `700 ${size}px ${DISP}`
  while (c.measureText(handle).width > 600 && size > 32) { size -= 2; c.font = `700 ${size}px ${DISP}` }
  const hw = c.measureText(handle).width
  const holo = c.createLinearGradient(76, 0, 76 + hw, 0)
  holo.addColorStop(0, '#7ff7ff'); holo.addColorStop(.35, '#d9e4ff'); holo.addColorStop(.65, '#c3a9ff'); holo.addColorStop(1, '#ff8fbb')
  c.shadowColor = 'rgba(138,107,255,.55)'; c.shadowBlur = 30
  c.fillStyle = holo
  c.fillText(handle, 76, 320)
  c.shadowBlur = 0
  // chrome sheen on the top half of the letters
  c.save()
  c.beginPath(); c.rect(76, 320 - size * .78, hw, size * .36); c.clip()
  c.fillStyle = 'rgba(255,255,255,.28)'
  c.fillText(handle, 76, 320)
  c.restore()
  c.fillStyle = '#8d9abb'
  c.font = `500 24px ${BODY}`
  c.fillText('Member of the first swarm cohort', 76, 366)

  // Hairline
  const hl = c.createLinearGradient(76, 0, 700, 0)
  hl.addColorStop(0, 'rgba(160,190,255,.35)'); hl.addColorStop(1, 'rgba(160,190,255,0)')
  c.fillStyle = hl
  c.fillRect(76, 420, 624, 1)

  // Details in three columns
  const issued = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()
  const cols = [['WALLET', shortWallet(wallet)], ['INVITE CODE', `${ref.slice(0, 4)}-${ref.slice(4)}`.toUpperCase()], ['ISSUED', issued]]
  cols.forEach(([label, value], i) => {
    const cx0 = 76 + i * 214
    if (i) { c.fillStyle = 'rgba(160,190,255,.14)'; c.fillRect(cx0 - 22, 452, 1, 64) }
    c.fillStyle = 'rgba(141,154,187,.85)'
    c.font = `500 13px ${MONO}`
    spaced(c, label, cx0, 472, 3)
    c.fillStyle = '#f2f6ff'
    c.font = `500 22px ${MONO}`
    c.fillText(value, cx0, 508)
  })

  // QR to the invite link
  const link = refLink(ref)
  const qs = 132, qx = W - 74 - qs, qy = H - 74 - qs - 6
  c.shadowColor = 'rgba(77,243,255,.35)'; c.shadowBlur = 30
  qrCode(c, link, qx, qy, qs)
  c.shadowBlur = 0
  c.fillStyle = 'rgba(141,154,187,.9)'
  c.font = `500 12px ${MONO}`
  spaced(c, 'SCAN TO JOIN', qx + qs, qy - 14, 3, 'right')

  // Footer: invite link and microtext
  c.fillStyle = '#4df3ff'
  c.font = `500 16px ${MONO}`
  c.fillText(link.replace(/^https?:\/\//, ''), 76, H - 86)
  c.fillStyle = 'rgba(141,154,187,.45)'
  c.font = `500 11px ${MONO}`
  spaced(c, `NO. ${ref.toUpperCase()} · NON-TRANSFERABLE · MULTI-AGENT AI THAT SHOWS ITS WORK`, 76, H - 60, 2.4)
  c.restore()

  // Frame: outer gradient hairline, inner hairline, corner ticks
  const frame = c.createLinearGradient(0, 0, W, H)
  frame.addColorStop(0, 'rgba(77,243,255,.9)'); frame.addColorStop(.5, 'rgba(138,107,255,.6)'); frame.addColorStop(1, 'rgba(255,46,126,.9)')
  c.strokeStyle = frame; c.lineWidth = 3
  c.beginPath(); c.roundRect(1.5, 1.5, W - 3, H - 3, 39); c.stroke()
  c.strokeStyle = 'rgba(232,241,255,.10)'; c.lineWidth = 1
  c.beginPath(); c.roundRect(22.5, 22.5, W - 45, H - 45, 26); c.stroke()
  c.strokeStyle = 'rgba(232,241,255,.5)'; c.lineWidth = 1.5
  for (const [tx2, ty2, sx, sy] of [[40, 40, 1, 1], [W - 40, 40, -1, 1], [40, H - 40, 1, -1], [W - 40, H - 40, -1, -1]]) {
    c.beginPath(); c.moveTo(tx2, ty2 + 14 * sy); c.lineTo(tx2, ty2); c.lineTo(tx2 + 14 * sx, ty2); c.stroke()
  }
}
