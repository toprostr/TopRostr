// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import handler from '../../api/signup.js'

const base = 'https://project.example'
const authorization = 'Bearer visitor-token'
const user = { id: 'auth-id', email: 'auth@example.com' }
const payload = {
  full_name: '  Ada Jones ', linkedin_url: ' https://linkedin.com/in/ada ', goal: ' Next role ',
  school: ' Monmouth ', grad_year: ' 2026 ', consent: true, turnstileToken: ' widget ',
  id: 'other-id', email: 'other@example.com', consent_at: '2000-01-01',
}
const fetchMock = vi.fn()

beforeEach(() => {
  vi.stubEnv('SUPABASE_URL', base)
  vi.stubEnv('SUPABASE_ANON_KEY', 'public-key')
  vi.stubEnv('TURNSTILE_SECRET_KEY', 'private-test-value')
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

function reply(body, status = 200) {
  return new Response(body === null ? null : JSON.stringify(body), { status })
}

async function send(request = {}) {
  const req = { method: 'POST', headers: { authorization }, body: payload, ...request }
  const headers = {}
  const res = {
    setHeader(name, value) { headers[name] = value },
    status(status) { return { json: (body) => ({ status, body, headers }) } },
  }
  return handler(req, res)
}

it('rejects methods other than POST', async () => {
  const result = await send({ method: 'GET' })
  expect(result).toMatchObject({ status: 405, body: { error: 'method_not_allowed' }, headers: { Allow: 'POST' } })
})

it('returns not_configured with no upstream request', async () => {
  vi.stubEnv('TURNSTILE_SECRET_KEY', '')
  expect(await send()).toMatchObject({ status: 503, body: { error: 'not_configured' } })
  expect(fetchMock).not.toHaveBeenCalled()
})

it.each([{}, { authorization: 'Basic token' }])('rejects missing Bearer authentication', async (headers) => {
  expect(await send({ headers })).toMatchObject({ status: 401, body: { error: 'missing_token' } })
  expect(fetchMock).not.toHaveBeenCalled()
})

it.each([[{}, 401], [{ id: user.id }, 200]])('rejects invalid authenticated identity', async (body, status) => {
  fetchMock.mockResolvedValue(reply(body, status))
  expect(await send()).toMatchObject({ status: 401, body: { error: 'invalid_token' } })
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

it('reports failure of the Supabase Auth endpoint', async () => {
  fetchMock.mockResolvedValue(reply({}, 503))
  expect(await send()).toMatchObject({ status: 502, body: { error: 'supabase_unavailable' } })
})

it.each([
  [{ ...payload, linkedin_url: 'https://linkedin.com.evil.com' }, 'linkedin_url'],
  [{ ...payload, consent: 'true' }, 'consent'],
  [{ ...payload, sport: 1 }, 'sport'],
  [{ ...payload, turnstileToken: 'x'.repeat(2049) }, 'turnstileToken'],
  ['{', 'full_name'],
])('rejects invalid payloads before siteverify', async (body, field) => {
  fetchMock.mockResolvedValueOnce(reply(user))
  expect(await send({ body })).toMatchObject({
    status: 400, body: { error: 'invalid_payload', fields: { [field]: expect.any(String) } },
  })
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

it.each([
  [200, 'turnstile_failed', 400],
  [503, 'turnstile_unavailable', 502],
])('never inserts when siteverify fails with status %s', async (upstream, error, status) => {
  fetchMock.mockResolvedValueOnce(reply(user)).mockResolvedValueOnce(reply({ success: false }, upstream))
  expect(await send()).toMatchObject({ status, body: { error } })
  expect(fetchMock).toHaveBeenCalledTimes(2)
})

it('verifies the challenge and inserts only normalized data and the authenticated identity', async () => {
  fetchMock.mockResolvedValueOnce(reply(user)).mockResolvedValueOnce(reply({ success: true }))
    .mockResolvedValueOnce(reply(null, 201))
  expect(await send({ body: JSON.stringify(payload) })).toMatchObject({
    status: 201, body: { ok: true }, headers: { 'Cache-Control': 'no-store' },
  })
  expect(fetchMock).toHaveBeenNthCalledWith(1, `${base}/auth/v1/user`, {
    headers: { apikey: 'public-key', Authorization: authorization },
  })
  expect(fetchMock).toHaveBeenNthCalledWith(2, 'https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body: new URLSearchParams({ secret: 'private-test-value', response: 'widget' }),
  })
  const [url, options] = fetchMock.mock.calls[2]
  expect(url).toBe(`${base}/rest/v1/signups`)
  expect(options).toMatchObject({
    method: 'POST', headers: { apikey: 'public-key', Authorization: authorization, Prefer: 'return=minimal' },
  })
  expect(JSON.parse(options.body)).toEqual({
    id: user.id, email: user.email, full_name: 'Ada Jones', linkedin_url: 'https://linkedin.com/in/ada',
    goal: 'Next role', school: 'Monmouth', sport: null, grad_year: '2026',
  })
})

it.each([
  [409, 409, 'already_submitted'],
  [503, 502, 'insert_failed'],
])('reports an insert failure with upstream status %s', async (upstream, status, error) => {
  fetchMock.mockResolvedValueOnce(reply(user)).mockResolvedValueOnce(reply({ success: true }))
    .mockResolvedValueOnce(reply({}, upstream))
  expect(await send()).toMatchObject({ status, body: { error } })
})

it('reports a failed upstream connection', async () => {
  fetchMock.mockRejectedValueOnce(new TypeError('network'))
  expect(await send()).toMatchObject({ status: 502, body: { error: 'service_unavailable' } })
})
