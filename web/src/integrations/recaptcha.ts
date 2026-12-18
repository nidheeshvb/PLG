/**
 * Google reCAPTCHA v2 **invisible** (decided 2026-12-18: no tick box, so the forms look like the prototype;
 * Google shows its badge in the corner and a picture puzzle only to suspicious visitors).
 * Turned on by RECAPTCHA_SITE_KEY + RECAPTCHA_SECRET_KEY (keys of the type "v2 Invisible reCAPTCHA badge",
 * created in PLG's Google account). Unset: forms work without the check (local development).
 * Local testing: Google's public test keys always pass (see web/.env.example).
 * Each Form section can switch it off in the CMS ("Spam check"); see app/(frontend)/actions.ts.
 */

/**
 * The public key for the browser, or null when reCAPTCHA is off. Read when a page is rendered, and pages are
 * built ahead of time: set both keys before `npm run build` (and keep them set for the server, which checks).
 */
export const recaptchaSiteKey = () =>
  process.env.RECAPTCHA_SITE_KEY && process.env.RECAPTCHA_SECRET_KEY ? process.env.RECAPTCHA_SITE_KEY : null

export type RecaptchaResult = 'ok' | 'failed' | 'unavailable'

/**
 * Asks Google whether a token from the browser is valid (each token works once).
 * 'unavailable' = Google couldn't be reached or answered oddly: the caller lets the form through
 * (the honeypot still applies) rather than refusing real visitors while Google is down.
 */
export async function verifyRecaptcha(token: string, remoteIp?: string): Promise<RecaptchaResult> {
  const secret = process.env.RECAPTCHA_SECRET_KEY
  if (!secret) return 'ok'
  if (!token) return 'failed'
  try {
    const body = new URLSearchParams({ secret, response: token })
    if (remoteIp) body.set('remoteip', remoteIp)
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return 'unavailable'
    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] }
    if (data.success) return 'ok'
    console.warn('[recaptcha] refused:', data['error-codes']?.join(', ') || 'no reason given')
    return 'failed'
  } catch (err) {
    console.warn('[recaptcha] Google could not be reached; form let through', err)
    return 'unavailable'
  }
}
