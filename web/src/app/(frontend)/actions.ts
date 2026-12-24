'use server'

import { headers } from 'next/headers'

import { DISCIPLINES } from '@/collections/roleOptions'
import { verifyRecaptcha } from '@/integrations/recaptcha'
import { checkCv, CV_ERRORS, formatFileSize } from '@/lib/cvRules'
import { oneLine, sendFormEmail, sendFormEmailOrLog } from '@/lib/formEmail'
import { getPayloadClient, getRecaptchaKeys } from '@/lib/payload'
import type { Page } from '@/payload-types'

export type FormState = {
  ok: boolean
  errors?: Partial<Record<'name' | 'email' | 'discipline' | 'link' | 'company' | 'message' | 'consent' | 'cv', string>>
  error?: string
  /** First name, for the application form's thank-you message. */
  firstName?: string
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const str = (v: FormDataEntryValue | null, max = 5000) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

const sentFrom = async () => {
  const referer = (await headers()).get('referer')
  try {
    return referer ? new URL(referer).pathname : undefined
  } catch {
    return undefined
  }
}

const SEND_FAILED = 'Sorry, something went wrong. Please try again.'
const SPAM_CHECK_FAILED = 'We couldn’t confirm this was sent by a person. Please try again.'

type FormBlockOnPage = Extract<NonNullable<Page['layout']>[number], { blockType: 'form' }>

/** The Form sections on the page a form was sent from (null when the page can't be found). */
const formBlocksOn = async (path: string | undefined): Promise<FormBlockOnPage[] | null> => {
  if (!path) return null
  try {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({
      collection: 'pages',
      where: { path: { equals: path } },
      limit: 1,
      depth: 0,
      select: { layout: true },
    })
    if (!docs[0]) return null
    return (docs[0].layout ?? []).filter((b): b is FormBlockOnPage => b.blockType === 'form')
  } catch {
    return null
  }
}

/**
 * reCAPTCHA (integrations/recaptcha.ts). Required when the keys are set, unless every Form section of
 * this type on the sending page has "Spam check" switched off. Unknown page: required (a forged page
 * address can't skip it). Google unreachable: let through, logged.
 */
const spamCheckPasses = async (
  formData: FormData,
  formType: 'enquiry' | 'application' | 'contact',
  blocks: FormBlockOnPage[] | null,
) => {
  const keys = await getRecaptchaKeys()
  if (!keys) return true
  const ofType = blocks?.filter((b) => (b.formType ?? 'enquiry') === formType)
  if (ofType?.length && ofType.every((b) => b.spamCheck === false)) return true
  const h = await headers()
  const ip = h.get('cf-connecting-ip') || h.get('x-forwarded-for')?.split(',')[0]?.trim() || undefined
  const token = str(formData.get('g-recaptcha-response'), 4000)
  if (!token && formData.get('g-recaptcha-missing'))
    console.error('[recaptcha] a visitor\'s browser got no answer from Google (blocked, offline, or a wrong site key / missing domain in Header & footer → Spam check); send refused')
  return (await verifyRecaptcha(keys.secretKey, token, ip)) !== 'failed'
}

/**
 * The real content of a CV must match its ending (a renamed file is refused):
 * PDF "%PDF", old Word (OLE) D0 CF 11 E0, new Word (ZIP) "PK".
 */
const cvContentMatches = (name: string, bytes: Buffer) => {
  const ext = name.slice(name.lastIndexOf('.')).toLowerCase()
  if (ext === '.pdf') return bytes.subarray(0, 4).toString('latin1') === '%PDF'
  if (ext === '.doc') return bytes.subarray(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]))
  if (ext === '.docx') return bytes.subarray(0, 2).toString('latin1') === 'PK'
  return false
}

/** A safe attachment name: no folders, no line breaks or odd characters. */
const safeFileName = (name: string) =>
  oneLine(name.split(/[\\/]/).pop() || 'cv').replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(-120) || 'cv'

const nameAndEmail = (formData: FormData) => {
  const name = str(formData.get('name'), 200)
  const email = str(formData.get('email'), 320)
  const errors: NonNullable<FormState['errors']> = {}
  if (name.length < 2) errors.name = 'Please enter your name'
  if (!EMAIL.test(email)) errors.email = 'Enter a valid email'
  return { name, email, errors }
}

/** Saves an enquiry from any "Form" block into Form messages and emails it to PLG. */
export async function submitEnquiry(_prev: FormState, formData: FormData): Promise<FormState> {
  // honeypot: real people never fill this hidden field
  if (str(formData.get('company_website'))) return { ok: true }

  const { name, email, errors } = nameAndEmail(formData)
  if (Object.keys(errors).length) return { ok: false, errors }
  const page = await sentFrom()
  if (!(await spamCheckPasses(formData, 'enquiry', await formBlocksOn(page)))) return { ok: false, error: SPAM_CHECK_FAILED }

  try {
    const payload = await getPayloadClient()
    const phone = str(formData.get('phone'), 50) || undefined
    const message = str(formData.get('message')) || undefined
    await payload.create({
      collection: 'form-submissions',
      overrideAccess: true,
      data: { form: 'enquiry', name, email, phone, message, page },
    })
    await sendFormEmailOrLog({
      subject: `Website enquiry from ${name}`,
      replyTo: email,
      intro: 'New enquiry from the website',
      rows: [
        ['Name', name],
        ['Email', email],
        ['Phone', phone],
        ['Message', message],
      ],
      page,
    })
    return { ok: true }
  } catch (err) {
    console.error('Enquiry could not be saved', err)
    return { ok: false, error: SEND_FAILED }
  }
}

/** Saves a job application ("Send us your profile") into Form messages and emails it with the CV attached. */
export async function submitApplication(_prev: FormState, formData: FormData): Promise<FormState> {
  if (str(formData.get('company_website'))) return { ok: true }

  const { name, email, errors } = nameAndEmail(formData)
  const discipline = str(formData.get('discipline'), 100)
  if (!(DISCIPLINES as readonly string[]).includes(discipline)) errors.discipline = 'Choose the discipline closest to yours.'
  const link = str(formData.get('link'), 500)
  if (link && !/^https?:\/\/\S+\.\S+/i.test(link)) errors.link = 'Enter a full link, starting with https://'

  // CV (optional): checked here again, attached to the email, never stored (docs/backlog-cv-upload.md)
  const file = formData.get('cv')
  let cv: { filename: string; content: Buffer } | undefined
  if (file instanceof File && file.size > 0) {
    const problem = checkCv(file.name, file.size)
    if (problem) errors.cv = problem
    else {
      const content = Buffer.from(await file.arrayBuffer())
      if (cvContentMatches(file.name, content)) cv = { filename: safeFileName(file.name), content }
      else errors.cv = CV_ERRORS.type
    }
  }
  if (Object.keys(errors).length) return { ok: false, errors }
  const page = await sentFrom()
  if (!(await spamCheckPasses(formData, 'application', await formBlocksOn(page)))) return { ok: false, error: SPAM_CHECK_FAILED }

  try {
    const payload = await getPayloadClient()
    // only accept a role that is really open; anything else is a general application
    const roleId = str(formData.get('role'), 50)
    let role = 'General application'
    if (/^\d+$/.test(roleId)) {
      const found = await payload
        .findByID({ collection: 'roles', id: Number(roleId), depth: 0 })
        .catch(() => null)
      if (found?.isOpen) role = found.title
    }
    const message = str(formData.get('message')) || undefined
    const cvFile = cv ? `${cv.filename}, ${formatFileSize(cv.content.length)}` : undefined
    await payload.create({
      collection: 'form-submissions',
      overrideAccess: true,
      data: {
        form: 'application',
        name,
        email,
        role,
        discipline,
        profileLink: link || undefined,
        cvFile,
        message,
        page,
      },
    })
    // without a CV everything is already saved; with one, the applicant must know if it didn't go out
    await (cv ? sendFormEmail : sendFormEmailOrLog)({
      subject: `Job application: ${role} – ${name}`,
      replyTo: email,
      intro: 'New job application from the website',
      rows: [
        ['Name', name],
        ['Email', email],
        ['Applying for', role],
        ['Discipline', discipline],
        ['LinkedIn or portfolio', link || undefined],
        ['CV', cvFile ? `${cvFile} (attached)` : 'No CV attached'],
        ['Message', message],
      ],
      page,
      attachments: cv ? [cv] : undefined,
    })
    return { ok: true, firstName: name.split(/\s+/)[0] }
  } catch (err) {
    console.error('Application could not be saved or emailed', err)
    return { ok: false, error: SEND_FAILED }
  }
}

const WORK_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/**
 * The choices offered by the Contact form section(s) on the page the form was sent from, or null
 * when the page can't be found (then only the length and number of choices are limited). E2E-3-3.
 */
const contactChoices = (blocks: FormBlockOnPage[] | null): Set<string> | null => {
  const forms = (blocks ?? []).filter((b) => b.formType === 'contact')
  if (!forms.length) return null
  return new Set(forms.flatMap((b) => (b.interests ?? []).map((i) => i.label)))
}

/**
 * Saves a detailed enquiry (Contact page) into Form messages: name, company, work email, phone,
 * what they want to unlock, message (10–1500 characters) and consent; then emails it to PLG.
 */
export async function submitContact(_prev: FormState, formData: FormData): Promise<FormState> {
  if (str(formData.get('company_website'))) return { ok: true }

  const name = str(formData.get('name'), 200)
  const company = str(formData.get('company'), 200)
  const email = str(formData.get('email'), 320)
  const message = str(formData.get('message'), 1500)
  const consent = formData.get('consent') === 'on'
  const page = await sentFrom()
  const blocks = await formBlocksOn(page)
  const offered = contactChoices(blocks)
  const interests = formData
    .getAll('interests')
    .map((v) => str(v, 200))
    .filter((v) => v && (!offered || offered.has(v)))
    .slice(0, 20)
  const errors: NonNullable<FormState['errors']> = {}
  if (name.length < 2) errors.name = 'Add your name.'
  if (company.length < 2) errors.company = 'Add the company you’re contacting us from.'
  if (!WORK_EMAIL.test(email)) errors.email = 'Add a work email we can reply to, like name@company.com.'
  if (message.length < 10) errors.message = 'Tell us a little about the ambition, even a sentence or two.'
  if (!consent) errors.consent = 'Tick to let us use your details to reply.'
  if (Object.keys(errors).length) return { ok: false, errors }
  if (!(await spamCheckPasses(formData, 'contact', blocks))) return { ok: false, error: SPAM_CHECK_FAILED }

  try {
    const payload = await getPayloadClient()
    const phone = str(formData.get('phone'), 50) || undefined
    await payload.create({
      collection: 'form-submissions',
      overrideAccess: true,
      data: {
        form: 'enquiry',
        name,
        email,
        company,
        phone,
        interests: interests.join('\n') || undefined,
        message,
        consent,
        page,
      },
    })
    await sendFormEmailOrLog({
      subject: `Contact enquiry from ${name}, ${company}`,
      replyTo: email,
      intro: 'New enquiry from the Contact page',
      rows: [
        ['Name', name],
        ['Company', company],
        ['Work email', email],
        ['Phone', phone],
        ['Looking to unlock', interests.join('\n') || undefined],
        ['Message', message],
        ['Consent', 'Agreed to be contacted about this enquiry'],
      ],
      page,
    })
    return { ok: true, firstName: name.split(/\s+/)[0] }
  } catch (err) {
    console.error('Contact enquiry could not be saved', err)
    return { ok: false, error: SEND_FAILED }
  }
}
