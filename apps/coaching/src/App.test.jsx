import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import App from './App.jsx'

vi.mock('./supabase.js', () => ({ bookingConfig: () => null }))

function renderRoute(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

it.each([
  ['/', /your career,\s*with a plan\./i],
  ['/about', 'About'],
  ['/book', 'Book an intro chat'],
  ['/missing', 'Page not found'],
])('renders the heading for %s', (path, name) => {
  renderRoute(path)
  expect(screen.getByRole('heading', { level: 1, name })).toBeInTheDocument()
  if (path === '/book') {
    expect(screen.getByText(/form isn't open yet/)).toBeInTheDocument()
  }
  if (path === '/missing') {
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/')
  }
})

it('links every booking control to the booking page', () => {
  renderRoute('/')
  const links = screen.getAllByRole('link', { name: 'Book an intro chat' })
  expect(links).toHaveLength(3)
  for (const link of links) {
    expect(link).toHaveAttribute('href', '/book')
  }
  fireEvent.click(links[1])
  expect(screen.getByRole('heading', { level: 1, name: 'Book an intro chat' })).toBeInTheDocument()
})

it('links to and focuses the home section from another route', () => {
  renderRoute('/about')
  const nav = screen.getByRole('navigation', { name: 'Primary' })
  const link = within(nav).getByRole('link', { name: 'How it works' })
  expect(link).toHaveAttribute('href', '/#how-it-works')
  fireEvent.click(link)
  expect(screen.getByRole('region', { name: 'How it works' })).toHaveFocus()
})

it('shows the footer copy and navigation', () => {
  renderRoute('/')
  const footer = within(screen.getByRole('contentinfo'))
  expect(footer.getByText("Independent coaching. Company names and logos belong to their owners and don't imply endorsement.")).toBeInTheDocument()
  expect(footer.getByText('© 2026 AS')).toBeInTheDocument()
  expect(footer.getByRole('link', { name: 'AS home' })).toHaveAttribute('href', '/')
  expect(footer.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
  expect(footer.getByRole('link', { name: 'How it works' })).toHaveAttribute('href', '/#how-it-works')
  expect(footer.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy')
})

it('opens the mobile menu and restores focus when dismissed with Escape', () => {
  renderRoute('/')
  const button = screen.getByRole('button', { name: 'Menu' })
  expect(button).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(button)
  expect(button).toHaveAttribute('aria-expanded', 'true')
  fireEvent.keyDown(within(screen.getByRole('navigation', { name: 'Primary' })).getByRole('link', { name: 'About' }), { key: 'Escape' })
  expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(button).toHaveFocus()
})

const founderNote = "I played D1 soccer at Monmouth, then went through internship and new-grad recruiting myself. Since then, I've been helping others make the same jump."

it('renders the home sections with the approved copy and logos in order', () => {
  renderRoute('/')
  const main = within(screen.getByRole('main'))
  expect(main.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)).toEqual([
    'Who this is for', 'What you get', 'A note from Alejandro', 'How it works',
    "Ready to talk about what's next?",
  ])
  for (const copy of [
    "1:1 career coaching for anyone serious about what's next.",
    'Getting ready for life after sport.',
    'Going after internships and first offers.',
    'Professionals looking for their next step.',
    'One-on-one coaching on direction, networking, interviews, and personal brand.',
    'Internships and early-career programs, coming soon.',
    founderNote,
    'Alejandro Suarez',
  ]) {
    expect(main.getByText(copy)).toBeInTheDocument()
  }
  const logos = within(main.getByRole('list', { name: 'Offers & Interviews' })).getAllByRole('img')
  expect(logos.map(({ alt }) => alt)).toEqual([
    'Capital One', 'Chase', 'Mastercard', 'Truist', 'Bristol Myers Squibb', 'Church & Dwight',
    "L'Oréal", 'Estée Lauder', 'Michael Kors', "Macy's", 'Tangle Teezer',
  ])
  const portrait = main.getByRole('img', { name: 'Portrait of Alejandro Suarez' })
  expect(portrait).toHaveAttribute('loading', 'lazy')
  expect(portrait).toHaveAttribute('src', '/photos/headshot.jpg')
  expect(portrait.previousElementSibling).toHaveAttribute('srcset', '/photos/headshot.webp')

  const steps = within(main.getByRole('region', { name: 'How it works' }))
  expect(steps.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent))
    .toEqual(['Book an intro chat', 'Review', 'Intro chat'])
  expect(steps.getByText(/sign in with an email link.*LinkedIn URL/)).toBeInTheDocument()
  expect(steps.getByText(/reaches out on LinkedIn with a calendar link/)).toBeInTheDocument()
  expect(steps.getByText(/leave with a plan for what's next/)).toBeInTheDocument()
})

it('renders the founder story and action photo on About', () => {
  renderRoute('/about')
  expect(screen.getByText(founderNote)).toBeInTheDocument()
  const main = within(screen.getByRole('main'))
  const photo = main.getByRole('img', { name: /Alejandro Suarez.*Monmouth kit/ })
  expect(photo).toHaveAttribute('src', '/photos/action-monmouth.jpg')
  expect(photo.previousElementSibling).toHaveAttribute('srcset', '/photos/action-monmouth.webp')
  expect(main.getByRole('link', { name: 'Book an intro chat' })).toHaveAttribute('href', '/book')
})

it('renders the privacy copy and deletion contact placeholder', () => {
  renderRoute('/privacy')
  expect(screen.getByRole('heading', { level: 1, name: 'Privacy' })).toBeInTheDocument()
  expect(screen.getByText(/name, email, LinkedIn URL, and notes/)).toBeInTheDocument()
  expect(screen.getByText(/only to review.*never sold or shared for marketing/)).toBeInTheDocument()
  expect(screen.getByText(/\[TODO: contact email\]/)).toBeInTheDocument()
})

it('closes the mobile menu after navigating', () => {
  renderRoute('/')
  const button = screen.getByRole('button', { name: 'Menu' })
  fireEvent.click(button)
  fireEvent.click(within(screen.getByRole('navigation', { name: 'Primary' })).getByRole('link', { name: 'About' }))
  expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(screen.getByRole('heading', { name: 'About', level: 1 })).toBeInTheDocument()
})
