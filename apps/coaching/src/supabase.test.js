// @vitest-environment node
import { createHash } from 'node:crypto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const url = 'https://auth.example'
const key = 'public-key'
const request = vi.fn()
const storage = new Map()

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('VITE_SUPABASE_URL', url)
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', key)
  vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'widget-site')
  request.mockReset()
  storage.clear()
  vi.stubGlobal('fetch', request)
  vi.stubGlobal('localStorage', {
    getItem: (name) => storage.get(name) ?? null,
    setItem: (name, value) => storage.set(name, value),
    removeItem: (name) => storage.delete(name),
  })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function config() {
  return (await import('./supabase.js')).bookingConfig()
}

it.each(['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'VITE_TURNSTILE_SITE_KEY'])(
  'returns no booking configuration when %s is absent', async (name) => {
    vi.stubEnv(name, '')
    expect(await config()).toBeNull()
    expect(request).not.toHaveBeenCalled()
  },
)

it('generates the PKCE challenge, exchanges its verifier and persists the session', async () => {
  const { supabase, siteKey } = await config()
  expect(siteKey).toBe('widget-site')
  expect((await config()).supabase).toBe(supabase)
  expect(supabase.auth.getSession().data.session).toBeNull()
  const session = { access_token: 'token', expires_at: Date.now() / 1000 + 300, user: { email: 'ada@example.com' } }
  request.mockResolvedValueOnce(new Response(null, { status: 200 }))
    .mockResolvedValueOnce(Response.json(session))
  const emailRedirectTo = 'https://coaching.example/auth/callback'
  expect(await supabase.auth.signInWithOtp({ email: session.user.email, options: { emailRedirectTo } }))
    .toEqual({ error: false })
  expect(await supabase.auth.exchangeCodeForSession('callback-code')).toEqual({ data: { session } })
  expect(supabase.auth.getSession().data.session).toEqual(session)
  const [[otpUrl, otpOptions], [exchangeUrl, exchangeOptions]] = request.mock.calls
  expect(new URL(otpUrl).searchParams.get('redirect_to')).toBe(emailRedirectTo)
  expect(otpOptions.headers.apikey).toBe(key)
  const { code_verifier } = JSON.parse(exchangeOptions.body)
  expect(code_verifier).toMatch(/^[0-9a-f]{64}$/)
  expect(JSON.parse(otpOptions.body)).toMatchObject({
    email: session.user.email, create_user: true, code_challenge_method: 's256',
    code_challenge: createHash('sha256').update(code_verifier).digest('base64url'),
  })
  expect(exchangeUrl).toBe(`${url}/auth/v1/token?grant_type=pkce`)
  expect(JSON.parse(exchangeOptions.body).auth_code).toBe('callback-code')
  expect(await supabase.auth.exchangeCodeForSession('used-code')).toEqual({ data: { session: null } })
  expect(request).toHaveBeenCalledTimes(2)
})

it('returns no session when Supabase rejects the callback or omits credentials', async () => {
  const { supabase } = await config()
  request.mockResolvedValueOnce(new Response(null, { status: 200 }))
    .mockResolvedValueOnce(new Response(null, { status: 400 }))
    .mockResolvedValueOnce(Response.json({ user: {} }))
  await supabase.auth.signInWithOtp({
    email: 'ada@example.com', options: { emailRedirectTo: 'https://coaching.example/auth/callback' },
  })
  for (const code of ['rejected', 'incomplete']) {
    expect(await supabase.auth.exchangeCodeForSession(code)).toEqual({ data: { session: null } })
    expect(supabase.auth.getSession().data.session).toBeNull()
  }
})
