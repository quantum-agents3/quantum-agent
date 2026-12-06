const root = document.documentElement
const KEY = 'qa-theme'

export const getTheme = () => (root.dataset.theme === 'light' ? 'light' : 'dark')

export function setTheme(t) {
  // a short-lived class lets colours cross-fade instead of snapping
  root.classList.add('theming')
  root.dataset.theme = t
  try { localStorage.setItem(KEY, t) } catch { /* storage blocked */ }
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'light' ? '#eef2fb' : '#04050b')
  dispatchEvent(new Event('qa:theme'))
  setTimeout(() => root.classList.remove('theming'), 450)
}

export const toggleTheme = () => setTheme(getTheme() === 'light' ? 'dark' : 'light')
