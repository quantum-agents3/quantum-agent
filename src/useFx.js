import { useEffect } from 'react'

// Page-wide effects: scroll reveal, scroll progress, nav state, hero tilt, glass spotlight.
export default function useFx() {
  useEffect(() => {
    const root = document.documentElement
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0 })
    document.querySelectorAll('[data-r]').forEach(el => io.observe(el))

    const nav = document.querySelector('nav')
    const circ = document.querySelector('.circ')
    let ticking = false
    function onScroll() {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const max = root.scrollHeight - innerHeight
        root.style.setProperty('--sp', max > 0 ? (scrollY / max).toFixed(4) : 0)
        nav?.classList.toggle('scrolled', scrollY > 20)
        if (circ) {
          const r = circ.getBoundingClientRect()
          const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.75)))
          circ.style.setProperty('--tilt', `${(1 - p) * 16}deg`)
          circ.style.setProperty('--sc', (0.92 + p * 0.08).toFixed(3))
        }
        ticking = false
      })
    }
    function onMove(e) {
      const m = e.target.closest?.('.btn.glow')
      if (m && e.pointerType === 'mouse' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const r = m.getBoundingClientRect()
        m.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.28}px`
        m.onpointerleave = () => { m.style.translate = '' }
      }
      const g = e.target.closest?.('.glass')
      if (!g) return
      const r = g.getBoundingClientRect()
      g.style.setProperty('--mx', `${e.clientX - r.left}px`)
      g.style.setProperty('--my', `${e.clientY - r.top}px`)
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    addEventListener('pointermove', onMove, { passive: true })
    return () => {
      io.disconnect()
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
      removeEventListener('pointermove', onMove)
    }
  }, [])
}
