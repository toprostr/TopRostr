import { useEffect, useRef } from 'react'

let scriptReady

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  scriptReady ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    function fail() {
      script.remove()
      scriptReady = undefined
      reject(new Error('Unable to load the bot check.'))
    }
    script.onload = () => {
      const api = window.turnstile
      if (api) api.ready(() => resolve(api))
      else fail()
    }
    script.onerror = fail
    document.head.append(script)
  })
  return scriptReady
}

export default function Turnstile({ siteKey, onToken, onFailure }) {
  const container = useRef(null)

  useEffect(() => {
    let active = true
    let widget
    let api
    loadTurnstile().then((turnstile) => {
      if (!active) return
      api = turnstile
      widget = api.render(container.current, {
        sitekey: siteKey,
        size: container.current.clientWidth < 300 ? 'compact' : 'flexible',
        'response-field': false,
        callback: (token) => { if (active) onToken(token) },
        'error-callback': () => { if (active) onFailure() },
        'expired-callback': () => { if (active) onFailure() },
        'timeout-callback': () => { if (active) onFailure() },
      })
    }).catch(() => { if (active) onFailure() })
    return () => {
      active = false
      if (widget != null) api.remove(widget)
    }
  }, [siteKey, onToken, onFailure])

  return <div ref={container} />
}
