/**
 * Google reCAPTCHA v2 **invisible** (decided 2026-12-18: no tick box, so the forms look like the prototype;
 * Google shows its badge in the corner and a picture puzzle only to suspicious visitors).
 *
 * Keys (type "v2 Invisible reCAPTCHA badge", created in PLG's Google account) come from the CMS:
 * Header & footer → Spam check (`site-settings.recaptcha`), read by `getRecaptchaKeys()` in lib/payload.ts.
 * The browser asks for the site key when a form is first focused (/next/recaptcha), so a saved key applies at once. If both CMS fields are empty, RECAPTCHA_SITE_KEY +
 * RECAPTCHA_SECRET_KEY on the server are used (developer fallback); none set = forms work without the check.
 * Local testing: Google's public test keys always pass (see web/.env.example).
 * Each Form section can switch it off in the CMS ("Spam check"); see app/(frontend)/actions.ts.
 *
 * Import-free (the Site settings config uses KEY_PATTERN). A secret key can't be checked with Google without a
 * real visitor token, so a wrong one shows up at the first send: logged as an error, message let through.
 */

export type RecaptchaKeys = { siteKey: string; secretKey: string }
export type RecaptchaResult = 'ok' | 'failed' | 'unavailable'

/** Both keys, from the CMS values if both are filled in, else from the server's env, else null (off). */
export const pickRecaptchaKeys = (cms?: { siteKey?: string | null; secretKey?: string | null } | null): RecaptchaKeys | null => {
  const siteKey = cms?.siteKey?.trim()
  const secretKey = cms?.secretKey?.trim()
  if (siteKey && secretKey) return { siteKey, secretKey }
  const envSite = process.env.RECAPTCHA_SITE_KEY?.trim()
  const envSecret = process.env.RECAPTCHA_SECRET_KEY?.trim()
  return envSite && envSecret ? { siteKey: envSite, secretKey: envSecret } : null
}

/** reCAPTCHA keys are 40 characters of letters, digits, - and _. */
export const KEY_PATTERN = /^[\w-]{40}$/

const siteverify = async (secret: string, token: string, remoteIp?: string) => {
  const body = new URLSearchParams({ secret, response: token })
  if (remoteIp) body.set('remoteip', remoteIp)
  const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`siteverify ${res.status}`)
  return (await res.json()) as { success?: boolean; 'error-codes'?: string[] }
}

/**
 * Asks Google whether a token from the browser is valid (each token works once).
 * 'unavailable' = Google couldn't be reached, answered oddly, or says the secret key itself is wrong: the
 * caller lets the form through (the honeypot still applies) rather than losing real visitors' messages
 * over an outage or a mistyped key. Logged as an error so it gets noticed.
 */
export async function verifyRecaptcha(secret: string, token: string, remoteIp?: string): Promise<RecaptchaResult> {
  if (!token) return 'failed'
  try {
    const data = await siteverify(secret, token, remoteIp)
    if (data.success) return 'ok'
    const codes = data['error-codes'] ?? []
    if (codes.includes('invalid-input-secret') || codes.includes('missing-input-secret')) {
      console.error('[recaptcha] the secret key is wrong (Header & footer → Spam check); form let through')
      return 'unavailable'
    }
    console.warn('[recaptcha] refused:', codes.join(', ') || 'no reason given')
    return 'failed'
  } catch (err) {
    console.warn('[recaptcha] Google could not be reached; form let through', err)
    return 'unavailable'
  }
}

