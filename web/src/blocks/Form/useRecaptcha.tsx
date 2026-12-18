'use client'

import { useCallback, useRef } from 'react'

/**
 * Invisible reCAPTCHA v2 for a form (integrations/recaptcha.ts). Google's script loads the first time the
 * visitor focuses the form (not on page load), then shows its badge in the bottom-right corner. On send,
 * `getToken()` runs the check: usually instant, sometimes a picture puzzle. It resolves with the token, or
 * null when Google can't be used (the server then decides; a missing token is refused while keys are set).
 * With no site key (reCAPTCHA off) the hook does nothing.
 */

type Grecaptcha = {
  render: (el: HTMLElement, params: Record<string, unknown>) => number
  execute: (id: number) => void
  reset: (id: number) => void
}

declare global {
  interface Window {
    grecaptcha?: Grecaptcha
    __plgRecaptchaLoaded?: () => void
  }
}

let loading: Promise<Grecaptcha> | null = null
const loadScript = () =>
  (loading ??= new Promise<Grecaptcha>((resolve, reject) => {
    window.__plgRecaptchaLoaded = () => (window.grecaptcha ? resolve(window.grecaptcha) : reject(new Error('reCAPTCHA missing')))
    const script = document.createElement('script')
    script.src = 'https://www.google.com/recaptcha/api.js?onload=__plgRecaptchaLoaded&render=explicit'
    script.async = true
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error('reCAPTCHA could not load'))
    }
    document.head.appendChild(script)
  }))

const GIVE_UP_MS = 15000

/** True while Google's picture puzzle is on screen (its frame's holder is made visible). */
const challengeShown = () =>
  [...document.querySelectorAll<HTMLIFrameElement>('iframe[src*="recaptcha/api2/bframe"]')].some((f) => {
    for (let el: HTMLElement | null = f; el && el !== document.body; el = el.parentElement) {
      if (getComputedStyle(el).visibility === 'hidden') return false
    }
    return true
  })

export function useRecaptcha(siteKey: string | null | undefined) {
  const slotRef = useRef<HTMLDivElement>(null)
  const widget = useRef<{ g: Grecaptcha; id: number } | null>(null)
  const resolver = useRef<((token: string | null) => void) | null>(null)
  const running = useRef<Promise<string | null> | null>(null)

  // A token works once: clear the widget after each answer so the next send gets a fresh one.
  const finish = (token: string | null) => {
    resolver.current?.(token)
    resolver.current = null
    if (widget.current) widget.current.g.reset(widget.current.id)
  }

  /** Loads Google's script and sets up the invisible widget (once). */
  const prepare = useCallback(async () => {
    if (!siteKey) return null
    const g = await loadScript()
    if (!widget.current && slotRef.current) {
      const id = g.render(slotRef.current, {
        sitekey: siteKey,
        size: 'invisible',
        badge: 'bottomright',
        callback: (token: string) => finish(token),
        'error-callback': () => finish(null),
      })
      widget.current = { g, id }
    }
    return widget.current
  }, [siteKey])

  const warm = useCallback(() => {
    prepare().catch(() => {})
  }, [prepare])

  /** Runs the check. Called again while waiting (the visitor closed the puzzle and pressed Send): reopens it. */
  const getToken = useCallback((): Promise<string | null> => {
    if (running.current) {
      if (widget.current) widget.current.g.execute(widget.current.id)
      return running.current
    }
    const run = (async () => {
      const w = await prepare()
      if (!w) return null
      return new Promise<string | null>((resolve) => {
        // Time limit: with a wrong site key, or a domain missing from the key's list (Header & footer →
        // Spam check), Google never answers and the send would hang. After 15 s without an answer, not
        // counting time the picture puzzle is on screen, give up: the server then refuses with a message.
        let waited = 0
        const timer = setInterval(() => {
          if (!challengeShown()) waited += 1000
          if (waited >= GIVE_UP_MS) finish(null)
        }, 1000)
        resolver.current = (token) => {
          clearInterval(timer)
          resolve(token)
        }
        w.g.execute(w.id)
      })
    })()
      .catch(() => null)
      .finally(() => {
        running.current = null
      })
    running.current = run
    return run
  }, [prepare])

  return {
    /** Place inside the form; Google draws its (fixed-position) badge from here. */
    slot: siteKey ? <div ref={slotRef} /> : null,
    /** Put on the form's onFocus so the script loads before the visitor presses Send. */
    warm: siteKey ? warm : undefined,
    getToken: siteKey ? getToken : undefined,
  }
}
