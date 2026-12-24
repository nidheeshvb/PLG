import type { EmailAdapter } from 'payload'

/**
 * Outgoing email: form notifications (lib/formEmail.ts) and CMS password resets. Sent through Microsoft Graph
 * from a mailbox in PLG's Microsoft 365 (Entra app "PLG Website Mailer", decided 2026-12-24).
 * The site signs in as the app (client secret), so PLG's admin has to allow the app to send from GRAPH_MAILBOX.
 * On when all four GRAPH_* settings are filled in; otherwise Payload prints emails to the console (local development).
 */
const settings = () => {
  const {
    GRAPH_TENANT_ID: tenantId,
    GRAPH_CLIENT_ID: clientId,
    GRAPH_CLIENT_SECRET: clientSecret,
    GRAPH_MAILBOX: mailbox,
  } = process.env
  return tenantId && clientId && clientSecret && mailbox
    ? { tenantId, clientId, clientSecret, mailbox }
    : null
}
type Settings = NonNullable<ReturnType<typeof settings>>

/** True when real sending is switched on (otherwise Payload prints emails to the console). */
export const emailServiceOn = () => settings() !== null

/** Graph takes about 4 MB per request and base64 adds a third (CV limit: lib/cvRules.ts). */
const MAX_REQUEST_BYTES = 4 * 1024 * 1024
const TIMEOUT_MS = 30_000

const getToken = async ({ tenantId, clientId, clientSecret }: Settings): Promise<string> => {
  const res = await fetch(`https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
      scope: 'https://graph.microsoft.com/.default',
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  const json = await res.json()
  if (!json.access_token)
    throw new Error(`Microsoft sign-in failed: ${json.error_description ?? json.error}`)
  return json.access_token
}

/** The parts of an email we use. Payload's own type comes from a mail package this site doesn't install. */
type Address = string | { address?: string; name?: string } | Address[]
type File = {
  filename?: string | false
  content?: unknown
  contentType?: string
  encoding?: string
}
type Message = {
  to?: Address
  cc?: Address
  bcc?: Address
  replyTo?: Address
  subject?: string
  text?: unknown
  html?: unknown
  attachments?: File[]
}

type Recipient = { emailAddress: { address: string; name?: string } }

const toRecipients = (value?: Address): Recipient[] => {
  if (!value) return []
  if (Array.isArray(value)) return value.flatMap((item) => toRecipients(item))
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((address) => address.trim())
      .filter(Boolean)
      .map((address) => ({ emailAddress: { address } }))
  }
  return value.address
    ? [{ emailAddress: { address: value.address, name: value.name || undefined } }]
    : []
}

const toAttachments = (files?: File[]) =>
  (files ?? []).map(({ filename, content, contentType, encoding }) => {
    const base64 = Buffer.isBuffer(content)
      ? content.toString('base64')
      : typeof content === 'string' && encoding === 'base64'
        ? content
        : null
    // refuse instead of silently dropping a file
    if (!filename || base64 === null)
      throw new Error('Graph email: this kind of attachment is not supported')
    return {
      '@odata.type': '#microsoft.graph.fileAttachment',
      name: filename,
      contentType: contentType || 'application/octet-stream',
      contentBytes: base64,
    }
  })

const graphAdapter: EmailAdapter<void> = () => ({
  name: 'microsoft-graph',
  // Graph always sends as the mailbox, with the mailbox's own display name
  defaultFromAddress: settings()?.mailbox ?? '',
  defaultFromName: 'PLG Acachet Website',
  sendEmail: async (options) => {
    const message = options as Message
    const config = settings()
    if (!config) throw new Error('Graph email: a GRAPH_* setting is missing')
    const recipients = toRecipients(message.to)
    if (!recipients.length) throw new Error('Graph email: no recipient')
    const body = JSON.stringify({
      message: {
        subject: message.subject ?? '',
        body: message.html
          ? { contentType: 'HTML', content: String(message.html) }
          : { contentType: 'Text', content: String(message.text ?? '') },
        toRecipients: recipients,
        ccRecipients: toRecipients(message.cc),
        bccRecipients: toRecipients(message.bcc),
        replyTo: toRecipients(message.replyTo),
        attachments: toAttachments(message.attachments),
      },
      saveToSentItems: true,
    })
    if (Buffer.byteLength(body) > MAX_REQUEST_BYTES)
      throw new Error('Graph email: the attachment is too large')
    const res = await fetch(
      `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(config.mailbox)}/sendMail`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${await getToken(config)}`,
          'Content-Type': 'application/json',
        },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    )
    if (res.status !== 202)
      throw new Error(`Microsoft Graph refused the email (${res.status}): ${await res.text()}`)
  },
})

export const emailAdapter = (): EmailAdapter<void> | undefined =>
  emailServiceOn() ? graphAdapter : undefined
