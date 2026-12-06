// Motion quality: 'auto' picks lite on weak devices or when the first seconds run slow.
const root = document.documentElement
const KEY = 'qa-motion'

export function motionPref() {
  try { return localStorage.getItem(KEY) || 'auto' } catch { return 'auto' }
}
export const isLite = () => root.classList.contains('lite')

function apply(lite) {
  if (isLite() === lite) return
  root.classList.toggle('lite', lite)
  dispatchEvent(new Event('qa:perf'))
}

function weakDevice() {
  const cores = navigator.hardwareConcurrency || 8
  const mem = navigator.deviceMemory || 8
  const touch = matchMedia('(pointer: coarse)').matches
  return navigator.connection?.saveData || cores <= 2 || mem <= 2 || (touch && cores <= 4)
}

let probed = false
function probe() {
  // count long frames over ~1s once the page has settled
  setTimeout(() => {
    let n = 0, slow = 0, last = 0
    const f = t => {
      if (last && t - last > 34) slow++
      last = t
      if (++n < 60) requestAnimationFrame(f)
      else if (slow > 18 && motionPref() === 'auto') apply(true)
    }
    if (!document.hidden) requestAnimationFrame(f)
  }, 2500)
}

export function decide() {
  const m = motionPref()
  if (m === 'lite') return apply(true)
  if (m === 'full') return apply(false)
  if (weakDevice()) return apply(true)
  apply(false)
  if (!probed) { probed = true; probe() }
}

export function setMotion(m) {
  try { localStorage.setItem(KEY, m) } catch { /* storage blocked */ }
  decide()
}
