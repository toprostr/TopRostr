export const signupFields = [
  { name: 'full_name', label: 'Full name', max: 100, required: true, autoComplete: 'name' },
  { name: 'linkedin_url', label: 'LinkedIn URL', max: 300, required: true, type: 'url' },
  { name: 'goal', label: 'Goal / notes', max: 1000, required: true, multiline: true },
  { name: 'school', label: 'School (optional)', max: 100 },
  { name: 'sport', label: 'Sport (optional)', max: 100 },
  { name: 'grad_year', label: 'Graduation year (optional)', max: 4, inputMode: 'numeric' },
]

function isLinkedInUrl(value) {
  try {
    const url = new URL(value)
    return /^https:\/\//i.test(value) && !url.username && !url.password &&
      /^([a-z0-9-]+\.)*linkedin\.com$/i.test(url.hostname)
  } catch {
    return false
  }
}

export function validateSignup(input) {
  const values = {}
  const errors = {}
  for (const { name, label, max, required } of signupFields) {
    const raw = input?.[name]
    const value = typeof raw === 'string' ? raw.trim() : ''
    values[name] = value || null
    if (required && !value) {
      errors[name] = `Enter your ${label.toLowerCase()}.`
    } else if (raw != null && typeof raw !== 'string') {
      errors[name] = 'Enter text for this field.'
    } else if (name === 'grad_year' && value && !/^\d{4}$/.test(value)) {
      errors[name] = 'Enter a four-digit graduation year.'
    } else if (value.length > max) {
      errors[name] = `Use ${max} characters or fewer.`
    } else if (name === 'linkedin_url' && value && !isLinkedInUrl(value)) {
      errors[name] = 'Enter an HTTPS LinkedIn URL, such as https://www.linkedin.com/in/your-name.'
    }
  }
  if (input?.consent !== true) errors.consent = 'Agree to the privacy policy to continue.'
  const token = input?.turnstileToken
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) {
    errors.turnstileToken = 'Complete the bot check to continue.'
  }
  return { values, errors }
}
