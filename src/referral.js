import { X_HANDLE } from './site.js'

export const EMAIL_OK = v => /^[^\s@]{1,64}@[^\s@]{1,189}\.[^\s@]{2,63}$/.test(v.trim())
export const WALLET_OK = v => /^0x[0-9a-fA-F]{40}$/.test(v.trim())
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

export const refLink = ref => `${location.origin}/?ref=${ref}`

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

// Draws the shareable pass (1200×675, the size X shows in full) onto a canvas.
export async function drawPass(canvas, { x, wallet, ref }) {
  const W = 1200, H = 675
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')
  try {
    await Promise.race([
      Promise.all(['700 80px Unbounded', '600 28px Unbounded', '500 22px "JetBrains Mono"', '500 30px Manrope'].map(f => document.fonts.load(f))),
      new Promise(r => setTimeout(r, 2500)),
    ])
  } catch { /* fall back to system fonts */ }

  // Background and glows
  c.fillStyle = '#04050b'
  c.fillRect(0, 0, W, H)
  const glow = (gx, gy, r, color) => {
    const g = c.createRadialGradient(gx, gy, 0, gx, gy, r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'rgba(4,5,11,0)')
    c.fillStyle = g
    c.fillRect(0, 0, W, H)
  }
  glow(120, 60, 520, 'rgba(77,243,255,.20)')
  glow(940, 330, 460, 'rgba(138,107,255,.26)')
  glow(1150, 690, 420, 'rgba(255,46,126,.22)')

  // Faint grid
  c.strokeStyle = 'rgba(160,190,255,.05)'
  c.lineWidth = 1
  for (let gx = 0; gx <= W; gx += 48) { c.beginPath(); c.moveTo(gx + .5, 0); c.lineTo(gx + .5, H); c.stroke() }
  for (let gy = 0; gy <= H; gy += 48) { c.beginPath(); c.moveTo(0, gy + .5); c.lineTo(W, gy + .5); c.stroke() }

  // Gradient frame
  const frame = c.createLinearGradient(0, 0, W, H)
  frame.addColorStop(0, '#4df3ff')
  frame.addColorStop(.5, '#8a6bff')
  frame.addColorStop(1, '#ff2e7e')
  c.strokeStyle = frame
  c.lineWidth = 3
  c.beginPath()
  c.roundRect(22, 22, W - 44, H - 44, 34)
  c.stroke()

  // Bloch sphere, like the logo
  const cx = 925, cy = 330, r = 190
  c.lineWidth = 3
  c.strokeStyle = 'rgba(232,241,255,.9)'
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke()
  c.lineWidth = 2
  c.strokeStyle = 'rgba(232,241,255,.35)'
  c.beginPath(); c.ellipse(cx, cy, r, r * .36, 0, 0, Math.PI * 2); c.stroke()
  c.beginPath(); c.ellipse(cx, cy, r * .36, r, 0, 0, Math.PI * 2); c.stroke()
  // agent nodes on the orbit
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + .3
    const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r * .36
    c.fillStyle = i % 3 === 0 ? '#ff2e7e' : '#4df3ff'
    c.shadowColor = c.fillStyle
    c.shadowBlur = 16
    c.beginPath(); c.arc(px, py, 6, 0, Math.PI * 2); c.fill()
  }
  // state vector
  const tx = cx + r * .62, ty = cy - r * .74
  c.shadowColor = '#ff2e7e'
  c.shadowBlur = 24
  c.strokeStyle = '#ff2e7e'
  c.lineWidth = 7
  c.lineCap = 'round'
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(tx, ty); c.stroke()
  c.fillStyle = '#ff2e7e'
  c.beginPath(); c.arc(tx, ty, 15, 0, Math.PI * 2); c.fill()
  c.shadowBlur = 0
  c.fillStyle = '#e8f1ff'
  c.beginPath(); c.arc(cx, cy, 7, 0, Math.PI * 2); c.fill()

  // Brand
  c.textBaseline = 'alphabetic'
  c.fillStyle = '#e8f1ff'
  c.font = '600 28px Unbounded, system-ui, sans-serif'
  c.fillText('QUANTUM AGENT', 80, 104)
  c.fillStyle = '#4df3ff'
  c.font = '500 22px "JetBrains Mono", ui-monospace, monospace'
  c.fillText('// EARLY ACCESS PASS', 80, 196)

  // Handle, shrunk to fit
  const handle = `@${x}`
  let size = 84
  c.font = `700 ${size}px Unbounded, system-ui, sans-serif`
  while (c.measureText(handle).width > 590 && size > 34) { size -= 2; c.font = `700 ${size}px Unbounded, system-ui, sans-serif` }
  const hg = c.createLinearGradient(80, 0, 80 + Math.min(590, c.measureText(handle).width), 0)
  hg.addColorStop(0, '#4df3ff')
  hg.addColorStop(.5, '#b9a8ff')
  hg.addColorStop(1, '#ff7aab')
  c.fillStyle = hg
  c.fillText(handle, 80, 296)
  c.fillStyle = '#8d9abb'
  c.font = '500 30px Manrope, system-ui, sans-serif'
  c.fillText('joined the swarm.', 80, 350)

  // Details
  const row = (label, value, y) => {
    c.fillStyle = '#5b6785'
    c.font = '500 18px "JetBrains Mono", ui-monospace, monospace'
    c.fillText(label, 80, y)
    c.fillStyle = '#e8f1ff'
    c.font = '500 26px "JetBrains Mono", ui-monospace, monospace'
    c.fillText(value, 80, y + 36)
  }
  row('WALLET', shortWallet(wallet), 432)
  row('INVITE CODE', ref.toUpperCase(), 524)

  // Link
  c.fillStyle = '#4df3ff'
  c.font = '500 22px "JetBrains Mono", ui-monospace, monospace'
  const link = refLink(ref).replace(/^https?:\/\//, '')
  c.textAlign = 'right'
  c.fillText(link, W - 80, 610)
  c.textAlign = 'left'
}
