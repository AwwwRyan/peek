import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import './lib/install' // catch the install prompt as early as it fires
import App from './app/App'
import { SessionProvider } from './app/session'
import { registerSW } from './lib/push'

// Offline app shell + notifications. Dev registers it only when push is turned on.
if (import.meta.env.PROD && 'serviceWorker' in navigator) registerSW().catch(() => {})

// After a deploy, an open tab may ask for a lazy chunk that no longer exists: reload once to get the new build.
window.addEventListener('vite:preloadError', () => {
  if (Date.now() - Number(sessionStorage.getItem('peek.reloadedAt') ?? 0) < 10_000) return
  sessionStorage.setItem('peek.reloadedAt', String(Date.now()))
  location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <App />
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>,
)
