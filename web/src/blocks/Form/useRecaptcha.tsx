'use client'

import { useCallback, useRef } from 'react'

/**
 * Invisible reCAPTCHA v2 for a form (integrations/recaptcha.ts). Google's script loads the first time the
 * visitor focuses the form (not on page load), then shows its badge in the bottom-right corner. On send,
 * `getToken()` runs the check: usually instant, sometimes a picture puzzle. It resolves with the token, or
 * null when Google can't be used (the server then decides; a missing token is refused while keys are set).
 * The site key is asked from the server on first focus (`/next/recaptcha`, never cached), not built into the
 * page: a key saved in the CMS applies at once even where an older copy of the page is cached. No key (spam
 * check off on the server) → Google is never loaded and the form sends without a token.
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

/** The current site key from the server, asked once per page load (asked again if the request failed). */
let keyRequest: Promise<string | null> | null = null
const loadSiteKey = () =>
  (keyRequest ??= fetch('/next/recaptcha', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((d: { siteKey?: string | null }) => d.siteKey || null)
    .catch(() => {
      keyRequest = null
      return null
    }))

const GIVE_UP_MS = 15000
const SLOT_STYLE = { position: 'absolute', width: 0, height: 0 } as const

/** True while Google's picture puzzle is on screen (its frame's holder is made visible). */
const challengeShown = () =>
  [...document.querySelectorAll<HTMLIFrameElement>('iframe[src*="recaptcha/api2/bframe"]')].some((f) => {
    for (let el: HTMLElement | null = f; el && el !== document.body; el = el.parentElement) {
      if (getComputedStyle(el).visibility === 'hidden') return false
    }
    return true
  })

/** `enabled`: the Form section's Spam check switch. */
export function useRecaptcha(enabled: boolean | null | undefined) {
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
    if (!enabled) return null
    const siteKey = await loadSiteKey()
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
  }, [enabled])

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
    /**
     * Place inside the form; Google draws its (fixed-position) badge from here. Out of the layout (absolute,
     * no size): as a normal child it became an extra row of the form grid and made every form 28-30 px taller.
     */
    slot: enabled ? <div ref={slotRef} style={SLOT_STYLE} /> : null,
    /** Put on the form's onFocus so the key and Google's script load before the visitor presses Send. */
    warm: enabled ? warm : undefined,
    getToken: enabled ? getToken : undefined,
  }
}
