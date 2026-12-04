export const homeDescription = "Tell me your goals, and we'll see if I can help. No program and no pressure, just a conversation."

export const pages = {
  '/': {
    title: 'TopRostr | Career chats with Alejandro Suarez',
    description: homeDescription,
  },
  '/about': {
    title: 'About | TopRostr',
    description: 'Meet Alejandro Suarez, the founder of TopRostr, who helps others navigate early-career recruiting.',
  },
  '/book': {
    title: 'Book an intro chat | TopRostr',
    description: 'Request an intro chat with Alejandro Suarez at TopRostr to talk through your career goals and next steps.',
  },
  '/privacy': {
    title: 'Privacy | TopRostr',
    description: 'Learn how TopRostr uses the information you share when requesting an intro chat.',
  },
}

const signIn = {
  title: 'Sign in | TopRostr',
  description: 'Continue signing in to request an intro chat with TopRostr.',
}
const notFound = {
  title: 'Page not found | TopRostr',
  description: 'This page could not be found. Return to TopRostr to explore the site.',
}

export function siteOrigin(value) {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin
  } catch {
    // A missing or invalid override falls back to the production origin.
  }
  return 'https://toprostr.com'
}

export function pageHead(pathname, siteUrl) {
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/'
  const listed = Object.hasOwn(pages, path)
  const { title, description } = listed ? pages[path] : path === '/auth/callback' ? signIn : notFound
  const origin = siteOrigin(siteUrl)
  const image = `${origin}/og-image.png`
  const tags = [
    { name: 'description', content: description },
    { property: 'og:site_name', content: 'TopRostr' },
    { property: 'og:type', content: 'website' },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:image', content: image },
    { property: 'og:image:type', content: 'image/png' },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: 'TopRostr lockup' },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: image },
    { name: 'twitter:image:alt', content: 'TopRostr lockup' },
  ]

  if (path === '/auth/callback') tags.push({ name: 'robots', content: 'noindex' })
  if (listed) {
    const url = `${origin}${path}`
    tags.push({ rel: 'canonical', href: url }, { property: 'og:url', content: url })
  }

  return { title, tags }
}

export function updatePageHead(path, siteUrl) {
  const { title, tags } = pageHead(path, siteUrl)
  document.title = title
  document.head.querySelectorAll('[data-page-head]').forEach((tag) => tag.remove())
  for (const attributes of tags) {
    const tag = document.createElement(attributes.rel ? 'link' : 'meta')
    tag.setAttribute('data-page-head', '')
    for (const [key, value] of Object.entries(attributes)) tag.setAttribute(key, value)
    document.head.append(tag)
  }
}
