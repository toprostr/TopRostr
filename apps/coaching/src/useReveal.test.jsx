import { useRef } from 'react'
import { render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useReveal } from './useReveal.js'

function Example() {
  const container = useRef(null)
  useReveal(container)

  return (
    <div ref={container}>
      <h2 data-reveal="">Section heading</h2>
    </div>
  )
}

afterEach(() => vi.unstubAllGlobals())

it('reveals an element when it intersects and stops observing it', () => {
  let notify
  const observe = vi.fn()
  const unobserve = vi.fn()
  const disconnect = vi.fn()

  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback) {
      notify = callback
      Object.assign(this, { observe, unobserve, disconnect })
    }
  })
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })))

  const { unmount } = render(<Example />)
  const heading = screen.getByRole('heading')
  expect(observe).toHaveBeenCalledWith(heading)
  expect(heading).toHaveAttribute('data-reveal', 'pending')

  notify([{ target: heading, isIntersecting: false }])
  expect(heading).toHaveAttribute('data-reveal', 'pending')
  expect(unobserve).not.toHaveBeenCalled()

  notify([{ target: heading, isIntersecting: true }])
  expect(heading).toHaveAttribute('data-reveal', 'revealed')
  expect(unobserve).toHaveBeenCalledWith(heading)

  unmount()
  expect(disconnect).toHaveBeenCalledOnce()
})

it('keeps content visible immediately with reduced motion', () => {
  const Observer = vi.fn()
  const matchMedia = vi.fn(() => ({ matches: true }))
  vi.stubGlobal('IntersectionObserver', Observer)
  vi.stubGlobal('matchMedia', matchMedia)

  render(<Example />)
  const heading = screen.getByRole('heading')
  expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)')
  expect(Observer).not.toHaveBeenCalled()
  expect(heading).toHaveAttribute('data-reveal', '')
  expect(heading).toBeVisible()
})

it('keeps content visible without IntersectionObserver', () => {
  vi.stubGlobal('IntersectionObserver', undefined)

  render(<Example />)
  const heading = screen.getByRole('heading')
  expect(heading).toHaveAttribute('data-reveal', '')
  expect(heading).toBeVisible()
})
