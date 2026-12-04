import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { track } from '@vercel/analytics'
import Book, { AuthCallback } from './Book.jsx'
import { bookingConfig } from './supabase.js'

vi.mock('@vercel/analytics', () => ({ track: vi.fn() }))
vi.mock('./supabase.js', () => ({ bookingConfig: vi.fn() }))
vi.mock('./Turnstile.jsx', () => ({
  default: function MockTurnstile({ onToken, onFailure }) {
    return (
      <>
        <button type="button" onClick={() => onToken(' widget-token ')}>Complete check</button>
        <button type="button" onClick={onFailure}>Fail check</button>
      </>
    )
  },
}))

const session = { access_token: 'session-token', user: { email: 'person@example.com' } }
const auth = { getSession: vi.fn(), signInWithOtp: vi.fn(), exchangeCodeForSession: vi.fn() }
const request = vi.fn()

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('fetch', request)
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
  bookingConfig.mockReturnValue({ supabase: { auth }, siteKey: 'widget-site' })
  auth.getSession.mockResolvedValue({ data: { session } })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function route(path = '/book') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/book" element={<Book />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
      </Routes>
    </MemoryRouter>,
  )
}

const input = (label) => screen.getByLabelText(label)
const button = (name) => screen.getByRole('button', { name })
const send = () => fireEvent.click(button('Send intro-chat request'))
const change = (label, value) => fireEvent.change(input(label), { target: { value } })

async function showForm({ verify = true } = {}) {
  route()
  await screen.findByLabelText('Full name')
  change('Full name', '  Ada Jones ')
  change('LinkedIn URL', ' https://www.linkedin.com/in/ada ')
  change('Goal / notes', '  Find my next role. ')
  change('School (optional)', '  Monmouth ')
  change('Sport (optional)', '  Soccer ')
  change('Graduation year (optional)', ' 2026 ')
  fireEvent.click(input('I agree to the privacy policy.'))
  if (verify) fireEvent.click(button('Complete check'))
}

function response(status, body) {
  return new Response(JSON.stringify(body), { status })
}

it('explains that booking is closed when configuration is absent', () => {
  bookingConfig.mockReturnValue(null)
  route()
  expect(screen.getByText(/form isn't open yet/)).toBeInTheDocument()
  expect(auth.getSession).not.toHaveBeenCalled()
})

it('validates email, trims it, and requests a magic link with the callback URL', async () => {
  auth.getSession.mockResolvedValue({ data: { session: null } })
  auth.signInWithOtp.mockResolvedValue({ error: null })
  route()
  await screen.findByLabelText('Email')
  fireEvent.click(button('Send sign-in link'))
  expect(input('Email')).toHaveFocus()
  expect(input('Email')).toHaveAccessibleDescription('Enter a valid email address.')
  change('Email', '  person@example.com  ')
  fireEvent.click(button('Send sign-in link'))
  expect(await screen.findByRole('status')).toHaveTextContent('Check your email for your sign-in link.')
  expect(auth.signInWithOtp).toHaveBeenCalledWith({
    email: 'person@example.com',
    options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
  })
})

it('reports a session read error and a Supabase magic-link error', async () => {
  auth.getSession.mockRejectedValue(new Error('session'))
  auth.signInWithOtp.mockResolvedValue({ error: new Error('otp') })
  route()
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load your session.')
  change('Email', 'person@example.com')
  fireEvent.click(button('Send sign-in link'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not send your sign-in link.')
})

it('reports an offline magic-link request and a failed network retry', async () => {
  vi.mocked(Object.getOwnPropertyDescriptor(navigator, 'onLine').get).mockReturnValue(false)
  auth.signInWithOtp.mockRejectedValue(new TypeError('network'))
  route('/book?new-link')
  change('Email', 'person@example.com')
  fireEvent.click(button('Send sign-in link'))
  expect(screen.getByRole('alert')).toHaveTextContent("You're offline.")
  expect(auth.signInWithOtp).not.toHaveBeenCalled()
  vi.mocked(Object.getOwnPropertyDescriptor(navigator, 'onLine').get).mockReturnValue(true)
  fireEvent.click(button('Send sign-in link'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Check your internet connection')
})

it.each([
  ['/auth/callback#' + 'error_code=otp_expired', false],
  ['/auth/callback', false],
  ['/auth/callback?code=used', true],
])('offers a new sign-in link at %s', async (path, exchangesCode) => {
  auth.exchangeCodeForSession.mockResolvedValue({ data: { session: null } })
  route(path)
  expect(await screen.findByRole('alert')).toHaveTextContent('This sign-in link has expired or is invalid.')
  expect(auth.exchangeCodeForSession).toHaveBeenCalledTimes(Number(exchangesCode))
  fireEvent.click(screen.getByRole('link', { name: 'Request a new sign-in link' }))
  expect(input('Email')).not.toHaveAttribute('readonly')
})

it('opens the signed-in form after exchanging the callback code', async () => {
  auth.exchangeCodeForSession.mockResolvedValue({ data: { session } })
  route('/auth/callback?code=fresh')
  expect(await screen.findByLabelText('Full name')).toBeInTheDocument()
  expect(auth.exchangeCodeForSession).toHaveBeenCalledExactlyOnceWith('fresh')
})

it('labels inputs, keeps the auth email read-only, and focuses the first invalid field', async () => {
  route()
  await screen.findByLabelText('Full name')
  expect(input('Email')).toHaveAttribute('readonly')
  expect(input('Email')).toHaveValue(session.user.email)
  expect(screen.getByRole('link', { name: 'Read the privacy policy' })).toHaveAttribute('href', '/privacy')
  change('Full name', '  ')
  send()
  expect(input('Full name')).toHaveFocus()
  expect(input('Full name')).toHaveAccessibleDescription('Enter your full name.')
  expect(input('Full name')).toHaveAttribute('aria-invalid', 'true')
  expect(input('Goal / notes')).toHaveAttribute('aria-invalid', 'true')
  expect(input('LinkedIn URL')).toHaveAttribute('aria-invalid', 'true')
  expect(input('I agree to the privacy policy.')).toHaveAttribute('aria-invalid', 'true')
  expect(request).not.toHaveBeenCalled()
})

it.each(['invalid', 'http://linkedin.com/in/ada', 'https://linkedin.com.evil.com', 'javascript:alert(1)', 'https://other.example'])(
  'rejects %s as a LinkedIn URL', async (url) => {
    await showForm()
    change('LinkedIn URL', url)
    send()
    expect(input('LinkedIn URL')).toHaveFocus()
    expect(input('LinkedIn URL')).toHaveAccessibleDescription(/Enter an HTTPS LinkedIn URL/)
    expect(request).not.toHaveBeenCalled()
  },
)

it('rejects long values across the form and requires a four-digit graduation year', async () => {
  await showForm()
  change('Full name', 'a'.repeat(101))
  change('LinkedIn URL', `https://linkedin.com/in/${'a'.repeat(300)}`)
  change('Goal / notes', 'a'.repeat(1001))
  change('School (optional)', 'a'.repeat(101))
  change('Sport (optional)', 'a'.repeat(101))
  change('Graduation year (optional)', '20267')
  send()
  for (const label of ['Full name', 'LinkedIn URL', 'Goal / notes', 'School (optional)', 'Sport (optional)']) {
    expect(input(label)).toHaveAccessibleDescription(/characters or fewer/)
  }
  expect(input('Graduation year (optional)')).toHaveAccessibleDescription(/four-digit/)
  expect(request).not.toHaveBeenCalled()
})

it('requires the bot check and lets visitors retry a failed widget', async () => {
  await showForm({ verify: false })
  send()
  const group = screen.getByRole('group', { name: 'Bot check' })
  expect(group).toHaveFocus()
  expect(group).toHaveAccessibleDescription('Complete the bot check to continue.')
  fireEvent.click(button('Fail check'))
  send()
  expect(group).toHaveAccessibleDescription(/bot check failed/)
  fireEvent.click(button('Retry bot check'))
  fireEvent.click(button('Complete check'))
  expect(group).not.toHaveAttribute('aria-invalid')
  expect(request).not.toHaveBeenCalled()
})

it('trims submitted fields, ignores repeat submits, and confirms success', async () => {
  await showForm()
  let complete
  request.mockReturnValue(new Promise((resolve) => { complete = resolve }))
  const form = button('Send intro-chat request').form
  send()
  expect(button('Sending…')).toBeDisabled()
  fireEvent.submit(form)
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1))
  const [url, options] = request.mock.calls[0]
  expect(url).toBe('/api/signup')
  expect(options.headers.Authorization).toBe('Bearer session-token')
  expect(JSON.parse(options.body)).toEqual({
    full_name: 'Ada Jones', linkedin_url: 'https://www.linkedin.com/in/ada', goal: 'Find my next role.',
    school: 'Monmouth', sport: 'Soccer', grad_year: '2026', consent: true, turnstileToken: 'widget-token',
  })
  expect(track).not.toHaveBeenCalled()
  await act(async () => complete(response(201, { ok: true })))
  expect(track).toHaveBeenCalledExactlyOnceWith('intro_chat')
  expect(screen.getByRole('status')).toHaveTextContent("Thanks! I'll reach out to you on LinkedIn.")
})

it.each([
  ['turnstile_failed', /bot check failed/],
  ['insert_failed', /Could not send your request/],
  ['not_configured', /form isn't open yet/],
  ['invalid_token', /Your session has ended/],
])('shows an error for %s from the server', async (error, message) => {
  await showForm()
  request.mockResolvedValue(response(502, { error }))
  send()
  expect(await screen.findByRole('alert')).toHaveTextContent(message)
  expect(track).not.toHaveBeenCalled()
})

it('links a server validation error to its field', async () => {
  await showForm()
  request.mockResolvedValue(response(400, { error: 'invalid_payload', fields: { goal: 'Review your goal.' } }))
  send()
  expect(await screen.findByRole('alert')).toHaveTextContent('Review your goal.')
  expect(input('Goal / notes')).toHaveFocus()
})

it('handles disconnected browsers and failed network requests', async () => {
  await showForm()
  vi.mocked(Object.getOwnPropertyDescriptor(navigator, 'onLine').get).mockReturnValue(false)
  send()
  expect(screen.getByRole('alert')).toHaveTextContent("You're offline.")
  expect(request).not.toHaveBeenCalled()
  vi.mocked(Object.getOwnPropertyDescriptor(navigator, 'onLine').get).mockReturnValue(true)
  request.mockRejectedValue(new TypeError('Failed to fetch'))
  send()
  expect(await screen.findByRole('alert')).toHaveTextContent('Check your internet connection')
})

it.each([
  [{ error: new Error('auth') }, /Could not check your session/],
  [{ data: { session: null } }, /Your session has ended/],
])('handles an auth failure during submission', async (authResult, message) => {
  await showForm()
  auth.getSession.mockResolvedValue(authResult)
  send()
  expect(await screen.findByRole('alert')).toHaveTextContent(message)
  expect(track).not.toHaveBeenCalled()
  expect(request).not.toHaveBeenCalled()
})

it.each(['not-an-email', `${'a'.repeat(250)}@example.com`])('rejects an invalid or overlong email (%s)', (email) => {
  route('/book?new-link')
  change('Email', email)
  fireEvent.click(button('Send sign-in link'))
  expect(input('Email')).toHaveFocus()
  expect(input('Email')).toHaveAccessibleDescription('Enter a valid email address.')
  expect(auth.signInWithOtp).not.toHaveBeenCalled()
})

it('ignores another magic-link submit while one is pending', async () => {
  let finish
  auth.signInWithOtp.mockReturnValue(new Promise((resolve) => { finish = resolve }))
  route('/book?new-link')
  change('Email', 'person@example.com')
  const sendLink = button('Send sign-in link')
  fireEvent.click(sendLink)
  expect(sendLink).toBeDisabled()
  fireEvent.submit(sendLink.form)
  expect(auth.signInWithOtp).toHaveBeenCalledTimes(1)
  await act(async () => finish({ error: null }))
  expect(screen.getByRole('status')).toHaveTextContent('Check your email')
})

it('allows a new sign-in link when exchanging an expired code fails', async () => {
  auth.exchangeCodeForSession.mockResolvedValue({ error: new Error('expired') })
  route('/auth/callback?code=expired')
  expect(await screen.findByRole('alert')).toHaveTextContent('This sign-in link has expired or is invalid.')
  expect(screen.getByRole('link', { name: 'Request a new sign-in link' })).toHaveAttribute('href', '/book?new-link')
})
