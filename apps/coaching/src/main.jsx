import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/source-serif-4/wght.css'
import { sanitizeAnalyticsEvent } from './analytics.js'
import App from './App.jsx'
import './styles.css'

const enableAnalytics = import.meta.env.VERCEL === '1'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
    {enableAnalytics && (
      <>
        <Analytics mode="production" beforeSend={sanitizeAnalyticsEvent} />
        <SpeedInsights beforeSend={sanitizeAnalyticsEvent} />
      </>
    )}
  </BrowserRouter>,
)
