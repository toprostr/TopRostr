import { useLayoutEffect } from 'react'

export function useReveal(container) {
  useLayoutEffect(() => {
    if (!window.IntersectionObserver || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return

    const elements = container.current.querySelectorAll('[data-reveal]')
    const observer = new window.IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        target.dataset.reveal = 'revealed'
        observer.unobserve(target)
      }
    })

    for (const element of elements) {
      observer.observe(element)
      element.dataset.reveal = 'pending'
    }

    return () => {
      observer.disconnect()
      for (const element of elements) element.dataset.reveal = ''
    }
  }, [container])
}
