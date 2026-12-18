import { getRecaptchaKeys } from '@/lib/payload'

export const dynamic = 'force-dynamic'

/**
 * The current reCAPTCHA site key (public) for the forms, or null when the spam check is off.
 * Fetched by the browser when a visitor first focuses a form (blocks/Form/useRecaptcha.tsx), so a key saved
 * in the CMS (Header & footer → Spam check) applies at once, whatever the page cache or CDN still holds.
 * Never cached (`/next/*` stays uncached at the CDN too). The secret key never leaves the server.
 */
export async function GET() {
  const keys = await getRecaptchaKeys()
  return Response.json({ siteKey: keys?.siteKey ?? null }, { headers: { 'Cache-Control': 'no-store' } })
}
