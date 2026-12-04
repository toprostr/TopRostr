import process from 'node:process'
import { validateSignup } from '../src/signupFields.js'

export default async function handler(req, res) {
  const fail = (status, error, details = {}) => res.status(status).json({ error, ...details })
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return fail(405, 'method_not_allowed')
  }

  const { SUPABASE_URL, SUPABASE_ANON_KEY, TURNSTILE_SECRET_KEY } = process.env
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !TURNSTILE_SECRET_KEY) {
    return fail(503, 'not_configured')
  }
  const authorization = req.headers.authorization
  if (!/^Bearer \S+$/i.test(authorization ?? '')) return fail(401, 'missing_token')

  try {
    const base = SUPABASE_URL.replace(/\/$/, '')
    const headers = { apikey: SUPABASE_ANON_KEY, Authorization: authorization }
    const auth = await fetch(`${base}/auth/v1/user`, { headers })
    if ([401, 403].includes(auth.status)) return fail(401, 'invalid_token')
    if (!auth.ok) return fail(502, 'supabase_unavailable')
    const user = await auth.json()
    if (!user?.id || !user?.email) return fail(401, 'invalid_token')

    const payload = typeof req.body === 'string' ? parseBody(req.body) : req.body
    const { values, errors } = validateSignup(payload)
    if (Object.keys(errors).length) return fail(400, 'invalid_payload', { fields: errors })

    const verify = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: TURNSTILE_SECRET_KEY, response: payload.turnstileToken.trim() }),
    })
    if (!verify.ok) return fail(502, 'turnstile_unavailable')
    const check = await verify.json()
    if (check.success !== true) return fail(400, 'turnstile_failed')

    const insert = await fetch(`${base}/rest/v1/signups`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ id: user.id, email: user.email, ...values }),
    })
    if (insert.status === 409) return fail(409, 'already_submitted')
    if (!insert.ok) return fail(502, 'insert_failed')
    return res.status(201).json({ ok: true })
  } catch {
    return fail(502, 'service_unavailable')
  }
}

function parseBody(body) {
  try {
    return JSON.parse(body)
  } catch {
    return null
  }
}
