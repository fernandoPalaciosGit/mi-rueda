import '@fontsource-variable/roboto-flex'
import { Capacitor } from '@capacitor/core'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// En la web, permite abrirla sin conexión. En las apps los archivos ya van dentro.
if (import.meta.env.PROD && !Capacitor.isNativePlatform()) navigator.serviceWorker?.register('./sw.js').catch(() => {})
