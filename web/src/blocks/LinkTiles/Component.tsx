import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'

import { type CoverSize, Media } from '@/components/ui/Media'
import { Section } from '@/components/ui/Section'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { isExternal, newTabProps, resolveHref } from '@/lib/links'
import type { LinkTilesBlock as LinkTilesBlockData } from '@/payload-types'

import styles from './Component.module.css'

/** Heading + expanding image tiles (prototype "More about us"). */
export function LinkTilesBlock({ eyebrow, title, gradientTitle, tileStyle, tiles, anchorId }: LinkTilesBlockData) {
  const numbered = tileStyle === 'numbered'
  // tiles share the row (fixed height): each is about 1/n of the width, and 4 tiles are about 0.5 (≤1100) / 0.7
  // wide per unit of height, fewer tiles proportionally wider; phones stack them full width
  const n = Math.max(1, tiles?.length ?? 1)
  const tileSizes: CoverSize[] = [
    { media: '(max-width: 900px)', vw: 100, box: 1.2 },
    { media: '(max-width: 1100px)', vw: Math.ceil(100 / n), box: (0.5 * 4) / n },
    { vw: Math.ceil(100 / n), box: (0.7 * 4) / n },
  ]
  return (
    <Section
      id={anchorId}
      className={[styles.section, tileStyle === 'tall' && styles.tall, numbered && styles.numbered].filter(Boolean).join(' ')}
    >
      <div className={styles.head}>
        <SectionHeader bare eyebrow={eyebrow} title={title} gradient={gradientTitle} />
      </div>
      <div className={styles.pan}>
        {tiles?.map((t, i) => {
          const href = resolveHref(t.link)
          const style = i ? ({ '--d': `${(i * 0.08).toFixed(2)}s` } as CSSProperties) : undefined
          const inner: ReactNode = (
            <>
              <Media resource={t.image} fill decorative sizes={tileSizes} />
              <span className={styles.ov}>
                {numbered && <span className={styles.k}>{String(i + 1).padStart(2, '0')}</span>}
                <span className={styles.t}>
                  {t.title}
                  <span aria-hidden="true">
                    <i className="arr" />
                  </span>
                </span>
                {t.text &&
                  (numbered ? (
                    <span className={styles.more}>
                      <span>
                        <span className={styles.d}>{t.text}</span>
                      </span>
                    </span>
                  ) : (
                    <span className={styles.d}>{t.text}</span>
                  ))}
              </span>
            </>
          )
          const props = {
            className: styles.pn,
            'data-reveal': '',
            style,
            'aria-label': t.link?.label || undefined,
          }
          if (!href)
            return (
              <div key={t.id ?? i} {...props}>
                {inner}
              </div>
            )
          if (isExternal(href) || href.startsWith('#'))
            return (
              <a key={t.id ?? i} href={href} {...props} {...newTabProps(t.link?.newTab)}>
                {inner}
              </a>
            )
          return (
            <Link key={t.id ?? i} href={href} {...props} {...newTabProps(t.link?.newTab)}>
              {inner}
            </Link>
          )
        })}
      </div>
    </Section>
  )
}
