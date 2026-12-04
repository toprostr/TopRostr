import { fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import Turnstile from './Turnstile.jsx'

const selector = 'script[src^="https://challenges.cloudflare.com/turnstile/"]'

afterEach(() => {
  delete window.turnstile
  document.querySelector(selector)?.remove()
})

it('reports a script-load error and permits another attempt', async () => {
  const onFailure = vi.fn()
  const view = render(<Turnstile siteKey="site" onToken={vi.fn()} onFailure={onFailure} />)
  const script = document.querySelector(selector)
  expect(script).not.toBeNull()
  fireEvent.error(script)
  await waitFor(() => expect(onFailure).toHaveBeenCalledOnce())
  expect(document.querySelector(selector)).toBeNull()
  view.unmount()
  render(<Turnstile siteKey="site" onToken={vi.fn()} onFailure={onFailure} />)
  expect(document.querySelector(selector)).not.toBe(script)
  fireEvent.error(document.querySelector(selector))
  await waitFor(() => expect(onFailure).toHaveBeenCalledTimes(2))
})

it('renders, handles widget callbacks, and removes the widget on exit', async () => {
  const onToken = vi.fn()
  const onFailure = vi.fn()
  window.turnstile = { render: vi.fn().mockReturnValue('widget-id'), remove: vi.fn() }
  const view = render(<Turnstile siteKey="site" onToken={onToken} onFailure={onFailure} />)
  await waitFor(() => expect(window.turnstile.render).toHaveBeenCalledOnce())
  const [, options] = window.turnstile.render.mock.calls[0]
  expect(options.sitekey).toBe('site')
  expect(options.size).toBe('compact')
  options.callback('token')
  expect(onToken).toHaveBeenCalledWith('token')
  for (const name of ['expired-callback', 'error-callback', 'timeout-callback']) options[name]()
  expect(onFailure).toHaveBeenCalledTimes(3)
  view.unmount()
  expect(window.turnstile.remove).toHaveBeenCalledWith('widget-id')
  options.callback('old-token')
  expect(onToken).toHaveBeenCalledOnce()
})

it('waits for the downloaded script to be ready before rendering', async () => {
  const onFailure = vi.fn()
  render(<Turnstile siteKey="site" onToken={vi.fn()} onFailure={onFailure} />)
  const ready = vi.fn((callback) => callback())
  window.turnstile = { ready, render: vi.fn().mockReturnValue('widget-id'), remove: vi.fn() }
  fireEvent.load(document.querySelector(selector))
  await waitFor(() => expect(window.turnstile.render).toHaveBeenCalledOnce())
  expect(ready).toHaveBeenCalledOnce()
  expect(onFailure).not.toHaveBeenCalled()
})
