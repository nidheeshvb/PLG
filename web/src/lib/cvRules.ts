/**
 * CV rules for the job application form, shared by the browser check (ApplicationForm) and the
 * server check (submitApplication). Import-free so client code can use it.
 *
 * 10 MB matches the prototype's drop zone ("PDF or Word, up to 10 MB") and fits email limits: an
 * attachment grows by about a third in an email (base64), so 10 MB is about 13.5 MB, under Resend's
 * 40 MB and Microsoft 365's default 35 MB. See docs/backlog-cv-upload.md before raising it.
 */
export const CV_MAX_BYTES = 10 * 1024 * 1024
export const CV_EXTENSIONS = ['.pdf', '.doc', '.docx'] as const

export const CV_ERRORS = {
  type: 'Upload your CV as a PDF or Word file (.pdf, .doc or .docx).',
  size: 'Your CV is larger than 10 MB. Please upload a smaller file.',
  empty: 'This file is empty. Please choose your CV again.',
} as const

const extensionOf = (name: string) => {
  const dot = name.lastIndexOf('.')
  return dot < 0 ? '' : name.slice(dot).toLowerCase()
}

/** Checks a picked file's name and size. Returns the error message, or null when it's fine. */
export const checkCv = (name: string, size: number): string | null => {
  if (!(CV_EXTENSIONS as readonly string[]).includes(extensionOf(name))) return CV_ERRORS.type
  if (size === 0) return CV_ERRORS.empty
  if (size > CV_MAX_BYTES) return CV_ERRORS.size
  return null
}

/** Size as shown to people: "1.2 MB" (or "350 KB" below 1 MB). */
export const formatFileSize = (bytes: number) =>
  bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`
