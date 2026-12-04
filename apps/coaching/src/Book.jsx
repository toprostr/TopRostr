import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { trackIntroChat } from './analytics.js'
import { bookingConfig } from './supabase.js'
import { signupFields, validateSignup } from './signupFields.js'
import Turnstile from './Turnstile.jsx'

const closed = "The intro-chat form isn't open yet. Check back soon."
const offline = "You're offline. Reconnect and try again."
const networkError = 'Check your internet connection and try again.'
const botError = 'The bot check failed or expired. Try the bot check again.'
const expired = 'This sign-in link has expired or is invalid.'
const serverErrors = {
  not_configured: closed,
  already_submitted: 'You already sent an intro-chat request.',
  missing_token: 'Your session has ended. Request a new sign-in link.',
  invalid_token: 'Your session has ended. Request a new sign-in link.',
  turnstile_failed: botError,
  turnstile_unavailable: 'The bot check service is unavailable. Try again shortly.',
}

function BookPage({ children }) {
  return (
    <section className="container simple-page book-page">
      <h1>Book an intro chat</h1>
      {children}
    </section>
  )
}

export default function Book() {
  const config = bookingConfig()
  const { search } = useLocation()
  const newLink = new URLSearchParams(search).has('new-link')
  if (!config) return <BookPage><p>{closed}</p></BookPage>
  return (
    <BookPage>
      {newLink ? <EmailForm supabase={config.supabase} /> : <Booking {...config} />}
    </BookPage>
  )
}

function Booking({ supabase, siteKey }) {
  const [state, setState] = useState({})
  useEffect(() => {
    let active = true
    async function loadSession() {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (error) throw error
        if (active) setState({ session: data.session })
      } catch {
        if (active) setState({ session: null, error: 'Could not load your session. Request a new sign-in link.' })
      }
    }
    void loadSession()
    return () => { active = false }
  }, [supabase])

  if (state.session === undefined) return <p role="status">Checking your sign-in…</p>
  if (state.session?.user?.email) {
    return <SignupForm supabase={supabase} email={state.session.user.email} siteKey={siteKey} />
  }
  return <EmailForm supabase={supabase} initialError={state.error} />
}

function FieldError({ name, message }) {
  return message && <p className="book-error" id={`${name}-error`} role="alert">{message}</p>
}

function fieldProps(name, errors) {
  return {
    id: name,
    name,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  }
}

function EmailForm({ supabase, initialError }) {
  const [error, setError] = useState(initialError)
  const [emailError, setEmailError] = useState()
  const [status, setStatus] = useState('idle')
  const sending = useRef(false)

  async function submit(event) {
    event.preventDefault()
    if (sending.current) return
    const input = event.currentTarget.elements.email
    const email = input.value.trim()
    setError(null)
    if (!email || input.validity.typeMismatch || email.length > 254) {
      setEmailError('Enter a valid email address.')
      input.focus()
      return
    }
    setEmailError(null)
    if (!navigator.onLine) {
      setError(offline)
      return
    }
    sending.current = true
    setStatus('sending')
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      })
      if (error) {
        setError('Could not send your sign-in link. Try again shortly.')
        setStatus('idle')
      } else {
        setStatus('sent')
      }
    } catch {
      setError(networkError)
      setStatus('idle')
    } finally {
      sending.current = false
    }
  }

  if (status === 'sent') return <p role="status">Check your email for your sign-in link.</p>
  return (
    <form className="book-form" onSubmit={submit} noValidate>
      <label htmlFor="email">Email</label>
      <input {...fieldProps('email', { email: emailError })} type="email" autoComplete="email" required />
      <FieldError name="email" message={emailError} />
      {error && <p className="book-error" role="alert">{error}</p>}
      <button className="book-link" disabled={status === 'sending'}>Send sign-in link</button>
    </form>
  )
}

export function AuthCallback() {
  const config = bookingConfig()
  const { search, hash } = useLocation()
  const [status, setStatus] = useState('checking')
  const exchange = useRef(null)
  const auth = config?.supabase.auth

  useEffect(() => {
    if (!auth) return
    const query = new URLSearchParams(search)
    const fragment = new URLSearchParams(hash.slice(1))
    const code = query.get('code')
    let active = true
    async function finish() {
      try {
        if (!code || [query, fragment].some((params) => params.has('error') || params.has('error_code'))) {
          if (active) setStatus('invalid')
          return
        }
        exchange.current ??= Promise.resolve().then(() => auth.exchangeCodeForSession(code))
        const { data, error } = await exchange.current
        if (active) setStatus(!error && data?.session?.user?.email ? 'signed-in' : 'invalid')
      } catch {
        if (active) setStatus('invalid')
      }
    }
    void finish()
    return () => { active = false }
  }, [auth, search, hash])

  if (status === 'signed-in') return <Navigate to="/book" replace />
  return (
    <BookPage>
      {!auth ? <p>{closed}</p> : status === 'checking' ? <p role="status">Checking your sign-in link…</p> : (
        <>
          <p role="alert">{expired}</p>
          <Link to="/book?new-link" replace>Request a new sign-in link</Link>
        </>
      )}
    </BookPage>
  )
}

function SignupForm({ supabase, email, siteKey }) {
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState(null)
  const [status, setStatus] = useState('idle')
  const [widgetKey, setWidgetKey] = useState(0)
  const token = useRef('')
  const sending = useRef(false)

  const useToken = useCallback((value) => {
    token.current = value
    setErrors((previous) => ({ ...previous, turnstileToken: undefined }))
  }, [])
  const botFailed = useCallback(() => {
    token.current = ''
    setErrors((previous) => ({ ...previous, turnstileToken: botError }))
  }, [])

  function resetWidget() {
    token.current = ''
    setWidgetKey((previous) => previous + 1)
  }

  function showErrors(form, fieldErrors) {
    setErrors(fieldErrors)
    const order = [...signupFields.map(({ name }) => name), 'consent', 'turnstileToken']
    const first = order.find((name) => fieldErrors[name])
    if (first) form.querySelector(`#${first}`).focus()
  }

  async function submit(event) {
    event.preventDefault()
    if (sending.current) return
    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    const payload = { ...fields, consent: fields.consent === 'on', turnstileToken: token.current }
    const { values, errors: invalid } = validateSignup(payload)
    setNotice(null)
    if (Object.keys(invalid).length) {
      if (invalid.turnstileToken && errors.turnstileToken) invalid.turnstileToken = errors.turnstileToken
      showErrors(form, invalid)
      return
    }
    setErrors({})
    if (!navigator.onLine) {
      setNotice(offline)
      return
    }
    sending.current = true
    setStatus('sending')
    let submitted = false
    try {
      const { data, error } = await supabase.auth.getSession()
      if (error) {
        setNotice('Could not check your session. Try again shortly.')
        return
      }
      if (!data.session?.access_token) {
        setNotice(serverErrors.invalid_token)
        return
      }
      const response = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ ...values, consent: payload.consent, turnstileToken: payload.turnstileToken.trim() }),
      })
      const result = await response.json().catch(() => null)
      if (response.ok && result?.ok === true) {
        submitted = true
        setStatus('submitted')
        trackIntroChat()
      } else if (result?.error === 'invalid_payload' && result.fields) {
        showErrors(form, result.fields)
      } else if (result?.error === 'turnstile_failed') {
        botFailed()
        form.querySelector('#turnstileToken').focus()
      } else {
        setNotice(serverErrors[result?.error] ?? 'Could not send your request. Try again shortly.')
      }
    } catch {
      setNotice(networkError)
    } finally {
      if (!submitted) {
        sending.current = false
        setStatus('idle')
        resetWidget()
      }
    }
  }

  if (status === 'submitted') return <p role="status">Thanks! I'll reach out to you on LinkedIn.</p>
  return (
    <form className="book-form" onSubmit={submit} noValidate>
      {signupFields.map(({ name, label, required, multiline, ...field }, index) => {
        const Control = multiline ? 'textarea' : 'input'
        return (
          <div className="book-field" key={name}>
            <label htmlFor={name}>{label}</label>
            <Control {...fieldProps(name, errors)} type={field.type} autoComplete={field.autoComplete}
              inputMode={field.inputMode} required={required} />
            <FieldError name={name} message={errors[name]} />
            {index === 0 && (
              <div className="book-field book-email">
                <label htmlFor="signup-email">Email</label>
                <input id="signup-email" type="email" value={email} readOnly />
              </div>
            )}
          </div>
        )
      })}
      <div className="book-field">
        <div className="book-consent">
          <input {...fieldProps('consent', errors)} type="checkbox" required />
          <label htmlFor="consent">I agree to the privacy policy.</label>
          <Link to="/privacy" target="_blank" rel="noopener">Read the privacy policy</Link>
        </div>
        <FieldError name="consent" message={errors.consent} />
      </div>
      <div {...fieldProps('turnstileToken', errors)} role="group" aria-label="Bot check" tabIndex={-1}>
        <Turnstile key={widgetKey} siteKey={siteKey} onToken={useToken} onFailure={botFailed} />
        <FieldError name="turnstileToken" message={errors.turnstileToken} />
        {errors.turnstileToken === botError && (
          <button type="button" className="book-retry" onClick={resetWidget}>Retry bot check</button>
        )}
      </div>
      {notice && <p className="book-error" role="alert">{notice}</p>}
      {notice === serverErrors.invalid_token && <Link to="/book?new-link">Request a new sign-in link</Link>}
      <button className="book-link" disabled={status === 'sending'}>
        {status === 'sending' ? 'Sending…' : 'Send intro-chat request'}
      </button>
    </form>
  )
}
