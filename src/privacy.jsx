import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './modes.css'
import './policy.css'
import Background from './components/Background.jsx'
import Privacy from './components/Privacy.jsx'
import Footer from './components/Footer.jsx'
import { decide } from './perf.js'

decide()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Background />
    <Privacy />
    <Footer base="./" />
  </StrictMode>,
)
