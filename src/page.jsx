import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './modes.css'
import './policy.css'
import Background from './components/Background.jsx'
import Footer from './components/Footer.jsx'
import Docs from './pages/Docs.jsx'
import Faq from './pages/Faq.jsx'
import Risk from './pages/Risk.jsx'
import Terms from './pages/Terms.jsx'
import Privacy from './pages/Privacy.jsx'
import { decide } from './perf.js'

// One entry for every standalone page; <body data-page="..."> picks the content.
const PAGES = { docs: Docs, faq: Faq, risk: Risk, terms: Terms, privacy: Privacy }
const Page = PAGES[document.body.dataset.page] || Privacy

decide()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Background />
    <Page />
    <Footer base="./" />
  </StrictMode>,
)
