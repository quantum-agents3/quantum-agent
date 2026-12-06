import { useEffect, useState } from 'react'
import { getTheme, toggleTheme } from '../theme.js'

export default function ThemeButton() {
  const [theme, setT] = useState(getTheme)
  useEffect(() => {
    const f = () => setT(getTheme())
    addEventListener('qa:theme', f)
    return () => removeEventListener('qa:theme', f)
  }, [])
  const light = theme === 'light'
  return (
    <button type="button" className={`tbtn${light ? ' light' : ''}`} onClick={toggleTheme}
      aria-label={light ? 'Switch to night mode' : 'Switch to day mode'} title={light ? 'Night mode' : 'Day mode'}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <g className="sun">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
        </g>
        <path className="moon" d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
      </svg>
    </button>
  )
}
