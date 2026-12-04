let client

export function bookingConfig() {
  const { VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_TURNSTILE_SITE_KEY } = import.meta.env
  if (!VITE_SUPABASE_URL || !VITE_SUPABASE_ANON_KEY || !VITE_TURNSTILE_SITE_KEY) return null
  client ??= createAuthClient(VITE_SUPABASE_URL.replace(/\/$/, ''), VITE_SUPABASE_ANON_KEY)
  return { supabase: client, siteKey: VITE_TURNSTILE_SITE_KEY }
}

function createAuthClient(url, key) {
  const storageKey = `coaching-auth:${url}`
  const verifierKey = `${storageKey}:verifier`
  const headers = { apikey: key, 'Content-Type': 'application/json' }

  async function signInWithOtp({ email, options }) {
    const verifier = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
    const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
      .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
    localStorage.setItem(verifierKey, verifier)

    const redirect = new URLSearchParams({ redirect_to: options.emailRedirectTo })
    const response = await fetch(`${url}/auth/v1/otp?${redirect}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email, create_user: true, code_challenge: challenge, code_challenge_method: 's256',
      }),
    })
    return { error: !response.ok }
  }

  async function exchangeCodeForSession(code) {
    const verifier = localStorage.getItem(verifierKey)
    if (!verifier) return { data: { session: null } }
    const response = await fetch(`${url}/auth/v1/token?grant_type=pkce`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
    })
    if (!response.ok) return { data: { session: null } }
    const { access_token, expires_at, expires_in, user } = await response.json()
    if (!access_token || !user?.email) return { data: { session: null } }
    const session = { access_token, expires_at: expires_at ?? Date.now() / 1000 + expires_in, user }
    // Replace any previous session only after exchanging a valid code.
    localStorage.setItem(storageKey, JSON.stringify(session))
    if (localStorage.getItem(verifierKey) === verifier) localStorage.removeItem(verifierKey)
    return { data: { session } }
  }

  function getSession() {
    const session = JSON.parse(localStorage.getItem(storageKey))
    return { data: { session: session?.expires_at > Date.now() / 1000 ? session : null } }
  }

  return { auth: { signInWithOtp, exchangeCodeForSession, getSession } }
}
