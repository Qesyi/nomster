import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ToastProvider } from './hooks/toast'
import { initMonitoring } from './lib/monitoring'
import './styles/app.css'

void initMonitoring()

// Only Chromium can run an SVG filter inside backdrop-filter, which is what bends the light behind
// the glass. Everything else gets the same glass minus the distortion (see app.css).
if ('userAgentData' in navigator) document.documentElement.classList.add('chromium')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <ToastProvider>
        <App />
      </ToastProvider>
    </ErrorBoundary>
  </StrictMode>,
)
