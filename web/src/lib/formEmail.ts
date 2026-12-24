import 'server-only'

import { emailServiceOn } from '@/integrations/email'
import { isLiveSite, siteUrl } from '@/lib/siteEnv'

import { getPayloadClient } from './payload'

/**
 * Emails a form submission to PLG (FORMS_NOTIFY_TO, default info@powerleaguegaming.com).
 * Reply-To is the visitor, so pressing Reply answers them. Decided 2026-12-17/18:
 * docs/backlog-form-emails.md. The submission is saved to Form messages before this runs.
 */

export const formsNotifyTo = () => process.env.FORMS_NOTIFY_TO || 'info@powerleaguegaming.com'

export type FormEmailAttachment = { filename: string; content: Buffer }

export type FormEmail = {
  subject: string
  /** Visitor's address (Reply-To). */
  replyTo: string
  /** Heading line at the top of the email. */
  intro: string
  /** Label → value rows; empty values are left out. */
  rows: [label: string, value: string | undefined][]
  /** Path of the page the form was sent from. */
  page?: string
  attachments?: FormEmailAttachment[]
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** No line breaks in a header value (subject, names). */
export const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').trim()

const pageUrl = (page?: string) => (page ? new URL(page, siteUrl).toString() : undefined)

export const buildFormEmail = (email: FormEmail) => {
  const rows = email.rows.filter((r): r is [string, string] => Boolean(r[1]))
  const from = pageUrl(email.page)
  const text = [
    email.intro,
    '',
    ...rows.map(([label, value]) => `${label}:\n${value}\n`),
    from ? `Sent from: ${from}` : '',
    '',
    'Reply to this email to answer them directly.',
  ].join('\n')

  const cell = 'padding:8px 12px;border-bottom:1px solid #e5e5e5;vertical-align:top;'
  const html = `<!DOCTYPE html><html><body style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#111;">
<p style="font-size:16px;margin:0 0 16px;"><strong>${escapeHtml(email.intro)}</strong></p>
<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;max-width:640px;">
${rows
  .map(
    ([label, value]) =>
      `<tr><td style="${cell}color:#666;white-space:nowrap;">${escapeHtml(label)}</td><td style="${cell}white-space:pre-wrap;">${escapeHtml(value)}</td></tr>`,
  )
  .join('\n')}
</table>
${from ? `<p style="color:#666;margin:16px 0 0;">Sent from: <a href="${escapeHtml(from)}">${escapeHtml(from)}</a></p>` : ''}
<p style="color:#666;margin:8px 0 0;">Reply to this email to answer them directly.</p>
</body></html>`

  return { subject: oneLine(email.subject), text, html }
}

/** Sends the email. Throws if the email service refuses it, or if the live site has none. */
export async function sendFormEmail(email: FormEmail) {
  const { subject, text, html } = buildFormEmail(email)
  const to = formsNotifyTo()
  const attachments = email.attachments?.map((a) => ({
    filename: a.filename,
    // Microsoft Graph takes base64
    content: a.content.toString('base64'),
    encoding: 'base64' as const,
  }))

  if (!emailServiceOn()) {
    // Printing the email isn't sending it: on the live site that would lose a CV without anyone knowing
    if (isLiveSite) throw new Error('Email is off: a GRAPH_* setting is missing')
    // Local development: Payload prints the email itself; this line shows what would be attached.
    const files = email.attachments?.map((a) => `${a.filename} (${a.content.length} bytes)`).join(', ')
    console.info(`[form email] to ${to} · reply-to ${email.replyTo} · "${subject}"${files ? ` · attached: ${files}` : ''}`)
  }

  const payload = await getPayloadClient()
  await payload.sendEmail({ to, replyTo: email.replyTo, subject, text, html, attachments })
}

/**
 * For a submission that is already complete in Form messages: a failed email is only logged. An error
 * would make the visitor send again and leave a second message. Not for a CV, which exists only in the email.
 */
export async function sendFormEmailOrLog(email: FormEmail) {
  try {
    await sendFormEmail(email)
  } catch (err) {
    console.error(`[form email] not sent, but the message is in Form messages: "${oneLine(email.subject)}"`, err)
  }
}
