export function trackBookingClick(location) {
  window.va?.('event', { name: 'cta_click', data: { location } })
}

export function trackIntroChat() {
  window.va?.('event', { name: 'intro_chat' })
}
