'use client'

import { useEffect, useRef, useState } from 'react'

import { submitApplication, type FormState } from '@/app/(frontend)/actions'
import { DISCIPLINES } from '@/collections/roleOptions'
import { Button } from '@/components/ui/Button/Button'
import { checkCv, formatFileSize } from '@/lib/cvRules'

import styles from './Application.module.css'
import { APPLY_ROLE_EVENT, type ApplyRoleDetail } from './applyEvent'
import { ErrorSummary, fieldA11y, useLockedActionState } from './formHelpers'
import { useRecaptcha } from './useRecaptcha'
import { Select } from './Select'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
type Errors = NonNullable<FormState['errors']>

type Props = {
  roles: { id: string; title: string }[]
  submitLabel: string
  successMessage: string
  note?: string | null
  /** The section's Spam check switch (keys and Google load on first focus: useRecaptcha). */
  spamCheck?: boolean
}

const disciplineOptions = [
  { value: '', label: 'Choose one' },
  ...DISCIPLINES.map((d) => ({ value: d, label: d })),
]

/**
 * Join Us "Send us your profile" form. "Start a new profile" remounts the inner form for a clean state.
 * The CV (PDF/Word, up to 3 MB: lib/cvRules.ts) is checked here and again on the server, then attached to
 * the application email; the website never stores it (docs/backlog-cv-upload.md).
 */
export function ApplicationForm(props: Props) {
  const [round, setRound] = useState(0)
  return <ApplicationFormInner key={round} {...props} onRestart={() => setRound(round + 1)} />
}

function ApplicationFormInner({ roles, submitLabel, successMessage, note, spamCheck, onRestart }: Props & { onRestart: () => void }) {
  const captcha = useRecaptcha(spamCheck)
  const [state, action, pending, lock] = useLockedActionState(submitApplication, captcha.getToken)
  const [clientErrors, setClientErrors] = useState<Errors>({})
  const [role, setRole] = useState('')
  const [discipline, setDiscipline] = useState('')
  const [cv, setCv] = useState<{ name: string; size: number } | null>(null)
  const [drag, setDrag] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const errors: Errors = { ...state.errors, ...clientErrors }
  const roleOptions = [{ value: '', label: 'General application' }, ...roles.map((r) => ({ value: r.id, label: r.title }))]

  // "Apply for this role" in the roles list fills in the role and its discipline
  useEffect(() => {
    const onApply = (e: Event) => {
      const { id, discipline: d } = (e as CustomEvent<ApplyRoleDetail>).detail
      setRole(id)
      if (d) {
        setDiscipline(d)
        setClientErrors((prev) => ({ ...prev, discipline: undefined }))
      }
    }
    window.addEventListener(APPLY_ROLE_EVENT, onApply)
    return () => window.removeEventListener(APPLY_ROLE_EVENT, onApply)
  }, [])

  const validate = (e: React.FormEvent<HTMLFormElement>) => {
    if (lock.isBusy()) return void e.preventDefault()
    const f = e.currentTarget
    const name = (f.elements.namedItem('name') as HTMLInputElement).value.trim()
    const email = (f.elements.namedItem('email') as HTMLInputElement).value.trim()
    const next: Errors = {}
    if (name.length < 2) next.name = 'Add your name.'
    if (!EMAIL.test(email)) next.email = 'Add an email we can reply to, like name@company.com.'
    if (!discipline) next.discipline = 'Choose the discipline closest to yours.'
    const file = (f.elements.namedItem('cv') as HTMLInputElement).files?.[0]
    const cvProblem = file ? checkCv(file.name, file.size) : null
    if (cvProblem) next.cv = cvProblem
    setClientErrors(next)
    const first = (['name', 'email', 'discipline', 'cv'] as const).find((k) => next[k])
    if (first) {
      e.preventDefault()
      ;(f.querySelector(`#f-${first}`) as HTMLElement | null)?.focus()
      return
    }
    lock.send(e)
  }
  const clear = (field: keyof Errors) => () => {
    if (clientErrors[field]) setClientErrors({ ...clientErrors, [field]: undefined })
  }
  const fieldClass = (field?: keyof Errors, full?: boolean) =>
    [styles.field, full && styles.full, field && errors[field] && styles.bad].filter(Boolean).join(' ')

  if (state.ok && !pending) {
    const roleTitle = roles.find((r) => r.id === role)?.title
    return (
      <div className={styles.form}>
        <div className={styles.done} role="status">
          <h3>{state.firstName ? `Thanks, ${state.firstName}.` : 'Thanks.'}</h3>
          <p>
            {roleTitle ? `Your profile for ${roleTitle} is with us. ` : ''}
            {successMessage}
          </p>
          <button type="button" onClick={onRestart}>
            Start a new profile
          </button>
        </div>
      </div>
    )
  }

  return (
    <form
      ref={formRef}
      className={styles.form}
      action={action}
      onSubmit={validate}
      onFocus={captcha.warm}
      noValidate
      aria-label="Send us your profile"
    >
      <div className={fieldClass('name')}>
        <label htmlFor="f-name">Full name</label>
        <input id="f-name" name="name" autoComplete="name" required onInput={clear('name')} {...fieldA11y(errors, 'name', 'f-name-err')} />
        <span id="f-name-err" className={styles.err}>{errors.name}</span>
      </div>
      <div className={fieldClass('email')}>
        <label htmlFor="f-email">Email</label>
        <input id="f-email" name="email" type="email" autoComplete="email" required onInput={clear('email')} {...fieldA11y(errors, 'email', 'f-email-err')} />
        <span id="f-email-err" className={styles.err}>{errors.email}</span>
      </div>
      <div className={fieldClass()}>
        <label id="l-role" htmlFor="f-role">
          Applying for
        </label>
        <Select id="f-role" name="role" labelledBy="l-role" options={roleOptions} value={role} onChange={setRole} />
      </div>
      <div className={fieldClass('discipline')}>
        <label id="l-discipline" htmlFor="f-discipline">
          Your discipline
        </label>
        <Select
          id="f-discipline"
          name="discipline"
          labelledBy="l-discipline"
          options={disciplineOptions}
          value={discipline}
          required
          errorId={errors.discipline ? 'f-discipline-err' : undefined}
          onChange={(v) => {
            setDiscipline(v)
            if (v) clear('discipline')()
          }}
        />
        <span id="f-discipline-err" className={styles.err}>{errors.discipline}</span>
      </div>
      <div className={fieldClass('link', true)}>
        <label htmlFor="f-link">LinkedIn or portfolio link</label>
        <input id="f-link" name="link" type="url" placeholder="https://" onInput={clear('link')} {...fieldA11y(errors, 'link', 'f-link-err')} />
        {errors.link && <span id="f-link-err" className={styles.err}>{errors.link}</span>}
      </div>
      <div className={fieldClass('cv', true)}>
        <label htmlFor="f-cv">CV</label>
        <div
          className={[styles.file, drag && styles.drag].filter(Boolean).join(' ')}
          onDragEnter={() => setDrag(true)}
          onDragOver={() => setDrag(true)}
          onDragLeave={() => setDrag(false)}
          onDrop={() => setDrag(false)}
        >
          <input
            id="f-cv"
            name="cv"
            type="file"
            accept=".pdf,.doc,.docx"
            {...fieldA11y(errors, 'cv', 'f-cv-err')}
            onChange={(e) => {
              const f = e.currentTarget.files?.[0]
              setCv(f ? { name: f.name, size: f.size } : null)
              setClientErrors({ ...clientErrors, cv: f ? (checkCv(f.name, f.size) ?? undefined) : undefined })
            }}
          />
          <span className={styles.fileIc} aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16">
              <path fill="none" stroke="currentColor" strokeWidth="1.4" d="M8 11V2M4.5 5.5L8 2l3.5 3.5M2 10v4h12v-4" />
            </svg>
          </span>
          <span className={styles.fileT}>
            {cv ? cv.name : 'Upload your CV'}
            <small>{cv ? `${formatFileSize(cv.size)} · choose again to replace` : 'PDF or Word, up to 3 MB'}</small>
          </span>
        </div>
        {errors.cv && <span id="f-cv-err" className={styles.err}>{errors.cv}</span>}
      </div>
      <div className={fieldClass(undefined, true)}>
        <label htmlFor="f-msg">What should we know?</label>
        <textarea id="f-msg" name="message" rows={3} maxLength={5000} />
      </div>
      <ErrorSummary errors={errors} />
      {captcha.slot}
      <input className={styles.hp} name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className={styles.foot}>
        <p role={state.error ? 'alert' : undefined} className={state.error ? styles.failed : undefined}>
          {state.error ?? note}
        </p>
        <Button type="submit" appearance="dark" disabled={pending}>
          {pending ? 'Sending…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}
