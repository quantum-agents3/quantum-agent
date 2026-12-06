import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './modes.css'
import App from './App.jsx'
import { decide } from './perf.js'

// Scroll reveal styles only apply once JS runs, so content stays visible without it.
document.documentElement.classList.add('js')
decide()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
