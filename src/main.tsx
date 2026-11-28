import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { defineCustomElements as jeepSqlite } from 'jeep-sqlite/loader'
import { Capacitor } from '@capacitor/core'

if (Capacitor.getPlatform() === 'web' && typeof window !== 'undefined') {
  jeepSqlite(window)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
