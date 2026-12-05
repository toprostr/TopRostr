import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import { track } from '@vercel/analytics'
import { sanitizeAnalyticsEvent } from './analytics.js'
import App from './App.jsx'
import { BOOKING_FORM_URL } from './bookingForm.js'
import { restrictedVisitorCopy } from './test/restrictedVisitorCopy.js'

vi.mock('@vercel/analytics', () => ({ track: vi.fn() }))
vi.mock('./supabase.js', () => ({ bookingConfig: () => null }))

const heroTitle = "Let's talk about what's next."
const heroSubtitle = "Tell me your goals, and we'll see if I can help. No program and no pressure, just a conversation."

function renderRoute(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

it.each([
  ['/', heroTitle],
  ['/about', 'Why TopRostr?'],
  ['/book', 'Book an intro chat'],
  ['/missing', 'Page not found'],
])('renders the heading for %s', (path, name) => {
  renderRoute(path)
  expect(screen.getByRole('heading', { level: 1, name })).toBeInTheDocument()
  if (path === '/missing') {
    expect(screen.getByRole('link', { name: 'Back to TopRostr' })).toHaveAttribute('href', '/')
  }
})

it('uses the published form URL', () => {
  expect(BOOKING_FORM_URL).toBe('https://forms.gle/yfzDHNuouXQDHByR9')
})

it.each([
  ['/', 3],
  ['/about', 2],
  ['/book', 2],
])('opens the form in a new tab from every booking link on %s', (path, count) => {
  renderRoute(path)
  const links = screen.getAllByRole('link', { name: 'Book an intro chat' })
  expect(links).toHaveLength(count)
  for (const link of links) {
    expect(link).toHaveAttribute('href', BOOKING_FORM_URL)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveClass('book-link')
  }
})

it('shows the booking instructions and form link on the booking page', () => {
  renderRoute('/book')
  const main = within(screen.getByRole('main'))
  expect(main.getByRole('heading', { level: 1, name: 'Book an intro chat' })).toBeInTheDocument()
  expect(main.getByText("Share a few details and I'll reach out to you on LinkedIn.")).toBeInTheDocument()
  expect(main.getByRole('link', { name: 'Book an intro chat' })).toHaveAttribute('href', BOOKING_FORM_URL)
  expect(main.queryByText(/form isn't open yet|sign-in link/i)).not.toBeInTheDocument()
  expect(main.queryByLabelText('Email')).not.toBeInTheDocument()
})

it.each(['/how-it-works', '/#how-it-works'])('redirects %s to the booking page', (path) => {
  renderRoute(path)
  expect(screen.getByRole('heading', { level: 1, name: 'Book an intro chat' })).toBeInTheDocument()
  expect(document.title).toBe('Book an intro chat | TopRostr')
  expect(new URL(document.querySelector('link[rel="canonical"]').href).pathname).toBe('/book')
})

it('shows only About and booking in the primary navigation', () => {
  renderRoute('/')
  const nav = within(screen.getByRole('navigation', { name: 'Primary' }))
  expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual(['About', 'Book an intro chat'])
})

it('renders the official TopRostr lockup without a byline in the header', () => {
  renderRoute('/')
  const header = within(screen.getByRole('banner'))
  const brand = header.getByRole('link', { name: 'TopRostr home' })
  expect(brand).toHaveAttribute('href', '/')
  expect(within(brand).getByAltText('')).toHaveAttribute('src', '/brand/lockup-white-gold.svg')
  expect(header.queryByText('with Alejandro Suarez')).not.toBeInTheDocument()
  expect(screen.queryByText('AS')).not.toBeInTheDocument()
  expect(screen.queryByText(/\bCONCEPT\b/)).not.toBeInTheDocument()
})

it('shows the footer copy and navigation', () => {
  renderRoute('/')
  const footer = within(screen.getByRole('contentinfo'))
  expect(footer.getByText("Independent career help. Company names and logos belong to their owners and don't imply endorsement.")).toBeInTheDocument()
  expect(footer.getByText('© 2026 TopRostr · Alejandro Suarez')).toBeInTheDocument()
  const brand = footer.getByRole('link', { name: 'TopRostr home' })
  expect(brand).toHaveAttribute('href', '/')
  expect(within(brand).getByAltText('')).toHaveAttribute('src', '/brand/lockup-navy-gold.svg')
  expect(footer.queryByText('with Alejandro Suarez')).not.toBeInTheDocument()
  expect(footer.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
  expect(footer.queryByRole('link', { name: 'How it works' })).not.toBeInTheDocument()
  expect(footer.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy')
})

it('opens the mobile menu and restores focus when dismissed with Escape', () => {
  renderRoute('/')
  const button = screen.getByRole('button', { name: 'Menu' })
  expect(button).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(button)
  expect(button).toHaveAttribute('aria-expanded', 'true')
  const nav = within(screen.getByRole('navigation', { name: 'Primary' }))
  expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual(['About', 'Book an intro chat'])
  fireEvent.keyDown(nav.getByRole('link', { name: 'About' }), { key: 'Escape' })
  expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(button).toHaveFocus()
})

const founderNote = "I played D1 soccer at Monmouth, then went through internship and new-grad recruiting myself. Since then, I've been helping others make the same jump."

it('renders a decorative icon above each audience and service heading', () => {
  renderRoute('/')
  for (const name of [
    'Student athletes.',
    'College students.',
    'Early career.',
    'New grad & internship planning',
    'Resume review',
    'Interview prep (non-technical)',
    'LinkedIn & personal brand',
    'Portfolio help',
  ]) {
    const heading = screen.getByRole('heading', { level: 3, name })
    const icon = heading.previousElementSibling
    expect(icon).toHaveAttribute('aria-hidden', 'true')
    expect(icon.tagName).toBe('svg')
    expect(icon.querySelector('path')).toHaveAttribute('d')
    expect(heading.parentElement).toHaveAttribute('data-reveal')
  }
})

it('renders the home sections with the approved copy and logos in order', () => {
  renderRoute('/')
  const main = within(screen.getByRole('main'))
  expect(main.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)).toEqual([
    'Who is this for?', 'How can I help?', 'A note from Alejandro',
    "Ready to talk about what's next?",
  ])
  for (const copy of [
    heroSubtitle,
    'Getting ready for life after sport.',
    'Going after internships and first offers.',
    'Professionals looking for their next step.',
    founderNote,
    'Alejandro Suarez',
  ]) {
    expect(main.getByText(copy)).toBeInTheDocument()
  }
  const help = within(main.getByRole('region', { name: 'How can I help?' }))
  expect(help.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent)).toEqual([
    'New grad & internship planning',
    'Resume review',
    'Interview prep (non-technical)',
    'LinkedIn & personal brand',
    'Portfolio help',
  ])
  for (const copy of [
    "A plan for internships and new-grad roles, from where you are to what's next.",
    "A clear, specific resume that matches the roles you're going after.",
    'Practice behavioral and recruiting conversations, not technical interviews.',
    'A profile and story that make it easy to understand your work.',
    "A focused set of work samples that show how you think and what you've done.",
    'Job board: internships and early-career programs, coming soon.',
  ]) {
    expect(help.getByText(copy)).toBeInTheDocument()
  }
  const logos = within(main.getByRole('list', { name: 'Offers & Interviews' })).getAllByRole('img')
  expect(logos.map(({ alt }) => alt)).toEqual([
    'Capital One', 'JPMorganChase', 'Mastercard', 'Truist', 'Bristol Myers Squibb', 'Church & Dwight',
    "L'Oréal", 'Estée Lauder', 'Michael Kors', "Macy's", 'KPMG', 'Nomura',
  ])
})

it('renders both photos in the homepage founder section', () => {
  renderRoute('/')
  const founder = within(screen.getByRole('region', { name: 'A note from Alejandro' }))
  expect(founder.getByText(founderNote)).toBeInTheDocument()
  expect(founder.getByText("I'm building a roster of people I can help, one conversation at a time.")).toBeInTheDocument()
  const action = founder.getByRole('img', { name: 'Alejandro Suarez with a soccer ball in a Monmouth kit' })
  const portrait = founder.getByRole('img', { name: 'Portrait of Alejandro Suarez' })
  expect(founder.getAllByRole('img')).toEqual([action, portrait])

  for (const [photo, name] of [[action, 'action-monmouth'], [portrait, 'headshot']]) {
    expect(photo).toHaveAttribute('loading', 'lazy')
    expect(photo).toHaveAttribute('src', `/photos/${name}.jpg`)
    expect(photo.previousElementSibling).toHaveAttribute('srcset', `/photos/${name}.webp`)
  }
})

it('renders the approved About copy, booking link, and action photo', () => {
  renderRoute('/about')
  const main = within(screen.getByRole('main'))
  expect(main.getByRole('heading', { name: 'Why TopRostr?', level: 1 })).toBeInTheDocument()
  expect(main.getAllByRole('paragraph').map((paragraph) => paragraph.textContent)).toEqual([
    "Most students are never shown how internship and new-grad recruiting actually works, and athletes have it hardest, since they're juggling practice, travel and class while everyone else is networking and prepping. TopRostr gives you a game plan: when to start, what to focus on, and how to stand out, in any industry.",
    "The approach is built with athletes in mind, but it works for anyone. I'm building a small rostr of people who are serious about what's next. If that's you, I'd like to hear your story.",
    'Alejandro Suarez',
  ])
  expect(main.getByRole('link', { name: 'Book an intro chat' })).toHaveAttribute('href', BOOKING_FORM_URL)
  const photo = main.getByRole('img', { name: /Alejandro Suarez.*Monmouth kit/ })
  expect(photo).toHaveAttribute('src', '/photos/action-monmouth.jpg')
  expect(photo.previousElementSibling).toHaveAttribute('srcset', '/photos/action-monmouth.webp')
})

it('renders the privacy copy and deletion contact link', () => {
  renderRoute('/privacy')
  expect(screen.getByRole('heading', { level: 1, name: 'Privacy' })).toBeInTheDocument()
  expect(screen.getByText(/The TopRostr intro-chat form collects your name, email, LinkedIn URL, and notes/)).toBeInTheDocument()
  expect(screen.getByText(/only to review.*never sold or shared for marketing/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'toprostr@gmail.com' })).toHaveAttribute('href', 'mailto:toprostr@gmail.com')
})

it('closes the mobile menu after navigating', () => {
  renderRoute('/')
  const button = screen.getByRole('button', { name: 'Menu' })
  fireEvent.click(button)
  fireEvent.click(within(screen.getByRole('navigation', { name: 'Primary' })).getByRole('link', { name: 'About' }))
  expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(screen.getByRole('heading', { name: 'Why TopRostr?', level: 1 })).toBeInTheDocument()
})

it('closes the mobile menu when the booking link is clicked and keeps Home open', () => {
  renderRoute('/')
  const button = screen.getByRole('button', { name: 'Menu' })
  fireEvent.click(button)
  const nav = within(screen.getByRole('navigation', { name: 'Primary' }))
  fireEvent.click(nav.getByRole('link', { name: 'Book an intro chat' }))
  expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(screen.getByRole('heading', { name: heroTitle, level: 1 })).toBeInTheDocument()
})

it('keeps Home open when the hero booking link is clicked', () => {
  renderRoute('/')
  const [heroBooking] = within(screen.getByRole('main')).getAllByRole('link', { name: 'Book an intro chat' })
  fireEvent.click(heroBooking)
  expect(screen.getByRole('heading', { name: heroTitle, level: 1 })).toBeInTheDocument()
})

it.each([
  ['/', 'TopRostr | Career chats with Alejandro Suarez', heroSubtitle],
  ['/about', 'About | TopRostr', 'A game plan for internship and new-grad recruiting, built with student athletes in mind.'],
  ['/book', 'Book an intro chat | TopRostr', /request an intro chat/i],
  ['/privacy', 'Privacy | TopRostr', /uses the information you share/i],
  ['/auth/callback', 'Sign in | TopRostr', /continue signing in/i],
  ['/missing', 'Page not found | TopRostr', /could not be found/i],
])('sets title and share metadata for %s', (path, title, description) => {
  renderRoute(path)
  const meta = (selector) => document.querySelector(`meta[${selector}]`).content
  expect(document.title).toBe(title)
  expect(document.body.textContent).not.toMatch(/\bAS\b/)
  for (const element of document.body.querySelectorAll('[aria-label], [alt], [title]')) {
    for (const attribute of ['aria-label', 'alt', 'title']) {
      expect(element.getAttribute(attribute) ?? '').not.toMatch(/\bAS\b/)
    }
  }
  expect(meta('name="description"')).toMatch(description)
  expect(meta('property="og:site_name"')).toBe('TopRostr')
  expect(meta('property="og:title"')).toBe(title)
  expect(meta('property="og:description"')).toMatch(description)
  expect(meta('name="twitter:title"')).toBe(title)
  expect(meta('name="twitter:description"')).toMatch(description)
  expect(meta('name="twitter:card"')).toBe('summary_large_image')
  expect(meta('property="og:image"')).toMatch(/\/og-image\.png$/)
  expect(meta('property="og:image:alt"')).toBe('TopRostr lockup')
  expect(meta('name="twitter:image"')).toBe(meta('property="og:image"'))
  expect(meta('name="twitter:image:alt"')).toBe('TopRostr lockup')
  expect(meta('property="og:image:width"')).toBe('1200')
  expect(meta('property="og:image:height"')).toBe('630')
})

it.each(['/', '/about', '/book', '/privacy', '/auth/callback', '/404'])(
  'keeps restricted wording out of rendered copy and metadata on %s',
  (path) => {
    vi.stubEnv('VITE_SITE_URL', 'https://toprostr.com')
    try {
      renderRoute(path)
      expect(document.body.textContent).not.toMatch(restrictedVisitorCopy)
      expect(document.title).not.toMatch(restrictedVisitorCopy)
      for (const tag of document.querySelectorAll('meta[content], script[type="application/ld+json"]')) {
        expect(tag.getAttribute('content') ?? tag.textContent, tag.outerHTML).not.toMatch(restrictedVisitorCopy)
      }
      for (const element of document.body.querySelectorAll('[aria-label], [alt], [title]')) {
        for (const attribute of ['aria-label', 'alt', 'title']) {
          expect(element.getAttribute(attribute) ?? '').not.toMatch(restrictedVisitorCopy)
        }
      }
    } finally {
      vi.unstubAllEnvs()
    }
  },
)

it('updates metadata and moves focus to main on client navigation', () => {
  vi.stubEnv('VITE_SITE_URL', 'https://coaching.example/')
  try {
    renderRoute('/')
    expect(document.querySelector('link[rel="canonical"]').href).toBe('https://coaching.example/')
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Primary' })).getByRole('link', { name: 'About' }))
    expect(screen.getByRole('main')).toHaveFocus()
    expect(document.title).toBe('About | TopRostr')
    expect(document.querySelectorAll('meta[name="description"]')).toHaveLength(1)
    expect(document.querySelector('link[rel="canonical"]').href).toBe('https://coaching.example/about')
    expect(document.querySelector('meta[property="og:url"]').content).toBe('https://coaching.example/about')
    expect(document.querySelector('meta[property="og:image"]').content).toBe('https://coaching.example/og-image.png')
  } finally {
    vi.unstubAllEnvs()
  }
})

it('uses the production origin for canonical and share URLs by default', () => {
  vi.stubEnv('VITE_SITE_URL', undefined)
  try {
    renderRoute('/about')
    expect(document.querySelector('link[rel="canonical"]').href).toBe('https://toprostr.com/about')
    expect(document.querySelector('meta[property="og:url"]').content).toBe('https://toprostr.com/about')
    expect(document.querySelector('meta[property="og:image"]').content).toBe('https://toprostr.com/og-image.png')
    expect(document.querySelector('meta[name="twitter:image"]').content).toBe('https://toprostr.com/og-image.png')
  } finally {
    vi.unstubAllEnvs()
  }
})

it('offers a skip link first and moves focus to the main landmark', () => {
  renderRoute('/')
  const skip = screen.getByRole('link', { name: 'Skip to content' })
  expect(screen.getAllByRole('link')[0]).toBe(skip)
  expect(skip).toHaveAttribute('href', '#main-content')
  fireEvent.click(skip)
  expect(screen.getByRole('main')).toHaveFocus()
})

it.each([
  ['/', 0, 'header'],
  ['/', 1, 'hero'],
  ['/', 2, 'closing'],
  ['/about', 1, 'about'],
  ['/book', 1, 'book'],
])('tracks the booking link on %s at index %s by location only', (path, index, location) => {
  track.mockClear()
  renderRoute(path)
  fireEvent.click(screen.getAllByRole('link', { name: 'Book an intro chat' })[index])
  expect(track).toHaveBeenCalledExactlyOnceWith('cta_click', { location })
})

it('closes the mobile menu when keyboard focus leaves the header', () => {
  renderRoute('/')
  const button = screen.getByRole('button', { name: 'Menu' })
  fireEvent.click(button)
  const [headerBooking, heroBooking] = screen.getAllByRole('link', { name: 'Book an intro chat' })
  fireEvent.blur(headerBooking, { relatedTarget: heroBooking })
  expect(button).toHaveAttribute('aria-expanded', 'false')
})

it.each([
  ['/auth/callback?code=example#access_token=example', '/auth/callback'],
  ['/Book/?email=person@example.com', '/book'],
  ['/missing/person@example.com', '/404'],
])('sends a fixed analytics URL for %s', (input, path) => {
  expect(sanitizeAnalyticsEvent({ type: 'pageview', url: input })).toEqual({
    type: 'pageview',
    url: new URL(path, window.location.origin).href,
  })
})

it('adds the header shadow after scrolling and removes it at the top', () => {
  vi.stubGlobal('scrollY', 0)
  try {
    renderRoute('/')
    const header = screen.getByRole('banner')
    expect(header).not.toHaveAttribute('data-scrolled')
    vi.stubGlobal('scrollY', 20)
    fireEvent.scroll(window)
    expect(header).toHaveAttribute('data-scrolled')
    vi.stubGlobal('scrollY', 0)
    fireEvent.scroll(window)
    expect(header).not.toHaveAttribute('data-scrolled')
  } finally {
    vi.unstubAllGlobals()
  }
})
