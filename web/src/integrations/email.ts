import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { resendAdapter } from '@payloadcms/email-resend'
import type { EmailAdapter } from 'payload'

const fromAddress = () => process.env.EMAIL_FROM_ADDRESS || 'no-reply@example.com'
const fromName = () => process.env.EMAIL_FROM_NAME || 'PLG Acachet Website'

/** True when a real email service is switched on (otherwise Payload prints emails to the console). */
export const emailServiceOn = () => Boolean(process.env.RESEND_API_KEY || process.env.SMTP_HOST)

/**
 * Outgoing email: form notifications (lib/formEmail.ts) and CMS password resets.
 * - RESEND_API_KEY set → Resend over HTTPS (decided 2026-12-18; DigitalOcean restricts outgoing SMTP).
 * - else SMTP_HOST set → any SMTP service (e.g. Amazon SES's SMTP endpoint on AWS).
 * - else none: Payload prints emails to the console (local development).
 */
export const emailAdapter = (): EmailAdapter | Promise<EmailAdapter> | undefined => {
  if (process.env.RESEND_API_KEY) {
    return resendAdapter({
      apiKey: process.env.RESEND_API_KEY,
      defaultFromAddress: fromAddress(),
      defaultFromName: fromName(),
    })
  }
  if (!process.env.SMTP_HOST) return undefined
  return nodemailerAdapter({
    defaultFromAddress: fromAddress(),
    defaultFromName: fromName(),
    transportOptions: {
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASS
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
    },
  }) as Promise<EmailAdapter>
}
