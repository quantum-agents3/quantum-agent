import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './modes.css'
import './admin.css'
import Admin from './components/Admin.jsx'

createRoot(document.getElementById('root')).render(<StrictMode><Admin /></StrictMode>)
