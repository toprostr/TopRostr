import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import App from './App.jsx'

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
  if (path === '/about' || path === '/book') {
    expect(screen.getByText('Coming soon.')).toBeInTheDocument()
  }
  if (path === '/missing') {
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/')
  }
})

it('links every booking control to the booking page', () => {
  renderRoute('/')
  const links = screen.getAllByRole('link', { name: 'Book an intro chat' })
  expect(links).toHaveLength(2)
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
