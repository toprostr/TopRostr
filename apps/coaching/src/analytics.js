import { track } from '@vercel/analytics'
import { pages } from './seo.js'

export function sanitizeAnalyticsEvent(event) {
  const url = new URL(event.url, window.location.origin)
  const path = url.pathname.toLowerCase().replace(/\/+$/, '') || '/'
  const route = Object.hasOwn(pages, path) || path === '/auth/callback' ? path : '/404'
  return { ...event, url: new URL(route, window.location.origin).href }
}

export function trackBookingClick(location) {
  track('cta_click', { location })
}

export function trackIntroChat() {
  track('intro_chat')
}
