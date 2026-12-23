'use client'

import { useEffect } from 'react'

// Each home section rises gently into view the first time it is scrolled to.
export default function ScrollReveal() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        seen.unobserve(entry.target)
        entry.target.firstElementChild?.animate(
          [{ opacity: 0, transform: 'translateY(48px) scale(.98)' }, { opacity: 1, transform: 'none' }],
          { duration: 900, easing: 'cubic-bezier(.2,.7,.2,1)' }
        )
      })
    }, { rootMargin: '0px 0px -80px 0px' })
    document.querySelectorAll('.hs').forEach((el) => seen.observe(el))
    return () => seen.disconnect()
  }, [])
  return null
}
