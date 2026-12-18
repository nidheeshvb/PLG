import type { GlobalConfig } from 'payload'

import { anyone, isLoggedIn, isLoggedInField } from '@/access'
import { ctaFields } from '@/fields/ctaFields'
import { linkArray } from '@/fields/link'
import { revalidateEverything } from '@/lib/revalidate'
import { validateSafeUrl } from '@/fields/safeUrl'
import { KEY_PATTERN } from '@/integrations/recaptcha'

const KEY_FORMAT = 'This doesn’t look like a reCAPTCHA key: it should be 40 letters, numbers, - or _ (copy it again from Google).'

/** Header, footer and other site-wide content. */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Header & footer',
  admin: { group: 'Settings', description: 'Menus and links shown on every page.' },
  access: { read: anyone, update: isLoggedIn },
  hooks: {
    afterChange: [
      ({ doc, req }) => {
        if (!req.context?.disableRevalidate) revalidateEverything(req.payload.logger)
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Header',
          fields: [
            (() => {
              const menu = linkArray({
                name: 'headerLinks',
                label: 'Menu links',
                appearance: false,
                maxRows: 6,
                description:
                  'The links in the top menu (and the mobile menu). The link for the page being viewed is highlighted automatically.',
              })
              return {
                ...menu,
                fields: [
                  ...menu.fields,
                  linkArray({
                    name: 'subLinks',
                    label: 'Sub-links in the mobile menu (optional)',
                    appearance: false,
                    maxRows: 6,
                    description: 'Shown indented under this link in the mobile menu, e.g. About → Overview, Our Story.',
                  }),
                ],
              }
            })(),
            {
              name: 'mobileMenuNote',
              type: 'text',
              label: 'Small text at the bottom of the mobile menu',
              defaultValue: '© 2026 PLG Acachet',
            },
          ],
        },
        {
          label: 'Call to action',
          description:
            'The white “Start a conversation” banner near the bottom of pages. Pages with a “Call to action banner” section show this unless they use their own text.',
          fields: [{ name: 'cta', type: 'group', label: false, fields: ctaFields({ required: false }) }],
        },
        {
          label: 'Company details',
          description: 'Used by the legal documents (their contact card and “Questions?” box).',
          fields: [
            {
              name: 'company',
              type: 'group',
              label: false,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', label: 'Company name', defaultValue: 'PLG Acachet', admin: { width: '50%' } },
                    { name: 'email', type: 'email', label: 'Email', admin: { width: '50%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'address', type: 'textarea', label: 'Address', admin: { width: '50%', rows: 2 } },
                    { name: 'phone', type: 'text', label: 'Phone', admin: { width: '50%' } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Footer',
          fields: [
            linkArray({ name: 'footerLinks', label: 'Footer links', appearance: false, maxRows: 8 }),
            linkArray({
              name: 'legalLinks',
              label: 'Legal links',
              appearance: false,
              shortLabel: true,
              maxRows: 5,
              description: 'Small links such as Privacy Policy, Terms and Conditions and Cookies.',
            }),
            {
              name: 'social',
              type: 'array',
              label: 'Social media',
              maxRows: 6,
              labels: { singular: 'Social link', plural: 'Social links' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'platform',
                      type: 'select',
                      required: true,
                      options: [
                        { label: 'Instagram', value: 'instagram' },
                        { label: 'LinkedIn', value: 'linkedin' },
                        { label: 'X (Twitter)', value: 'x' },
                        { label: 'YouTube', value: 'youtube' },
                        { label: 'Facebook', value: 'facebook' },
                        { label: 'TikTok', value: 'tiktok' },
                      ],
                      admin: { width: '40%' },
                    },
                    {
                      name: 'url',
                      type: 'text',
                      label: 'Web address',
                      required: true,
                      validate: validateSafeUrl,
                      admin: { width: '60%', placeholder: 'https://' },
                    },
                  ],
                },
              ],
            },
            {
              name: 'copyright',
              type: 'text',
              label: 'Copyright line',
              defaultValue: '© 2026 PLG Acachet. All rights reserved.',
            },
          ],
        },
        {
          label: 'Spam check',
          description:
            'Google reCAPTCHA keys for the website’s forms. Get them at google.com/recaptcha/admin with PLG’s Google account: type “Challenge (v2)” → “Invisible reCAPTCHA badge”, and add the website’s domain (e.g. plgacachet.com). Paste both keys, save, then send one test message from a form. Leave both empty to switch the check off (unless the developers have set keys on the server). Each Form section can also switch it off on its own.',
          fields: [
            {
              name: 'recaptcha',
              type: 'group',
              label: false,
              fields: [
                {
                  name: 'siteKey',
                  type: 'text',
                  label: 'Site key',
                  admin: { description: 'The public key Google shows first. Used in the visitor’s browser.' },
                  validate: (value: string | null | undefined, { siblingData }: { siblingData: { secretKey?: string | null } }) => {
                    const v = value?.trim()
                    if (!v) return siblingData?.secretKey?.trim() ? 'Add the site key too (or empty both).' : true
                    return KEY_PATTERN.test(v) || KEY_FORMAT
                  },
                },
                {
                  name: 'secretKey',
                  type: 'text',
                  label: 'Secret key',
                  // never in the public API; only signed-in users see and change it
                  access: { read: isLoggedInField, create: isLoggedInField, update: isLoggedInField },
                  admin: { description: 'The private key. Kept on the server only: it is never sent to the website’s pages. After saving, send a test message: a wrong key only shows up then.' },
                  validate: (value: string | null | undefined, { siblingData }: { siblingData: { siteKey?: string | null } }) => {
                    const v = value?.trim()
                    if (!v) return siblingData?.siteKey?.trim() ? 'Add the secret key too (or empty both).' : true
                    if (!KEY_PATTERN.test(v)) return KEY_FORMAT
                    return v === siblingData?.siteKey?.trim() ? 'This is the site key. Paste the secret key here.' : true
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
