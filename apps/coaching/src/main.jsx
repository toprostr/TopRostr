import { inject } from '@vercel/analytics'
import { injectSpeedInsights } from '@vercel/speed-insights'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/source-serif-4/wght.css'
import { sanitizeAnalyticsEvent } from './analytics.js'
import App from './App.jsx'
import './styles.css'

if (import.meta.env.VERCEL === '1') {
  inject({ mode: 'production', beforeSend: sanitizeAnalyticsEvent })
  injectSpeedInsights({ beforeSend: sanitizeAnalyticsEvent })
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
