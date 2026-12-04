import Image from 'next/image'
import type { CSSProperties } from 'react'

import type { Media as MediaDoc } from '@/payload-types'

/**
 * One `sizes` entry for a `fill` image cropped with object-fit: cover. `vw` is the box width; `box` is the box's
 * width ÷ height at that breakpoint (the narrowest it gets there). A photo wider than its box is drawn wider than
 * the box, so the width is scaled up by (photo ratio ÷ box ratio); without that a tall banner on a phone gets a
 * file about 3× too narrow and looks soft. Entries are tried in order like `sizes`; the last one has no `media`.
 */
export type CoverSize = { media?: string; vw: number; box?: number }

/** Full-width banners (page banner, case study banner): tall on phones, about 2:1 on wide screens. */
export const BANNER_SIZES: CoverSize[] = [
  { media: '(max-width: 480px)', vw: 100, box: 0.6 },
  { media: '(max-width: 900px)', vw: 100, box: 1 },
  { media: '(max-width: 1280px)', vw: 100, box: 1.3 },
  { vw: 100, box: 1.95 },
]

/** Turn CoverSize entries into a `sizes` string for this photo's own shape. */
export function coverSizes(resource: Pick<MediaDoc, 'width' | 'height'>, list: CoverSize[]) {
  const ratio = resource.width && resource.height ? resource.width / resource.height : null
  return list
    .map(({ media, vw, box }) => {
      const scale = ratio && box ? Math.max(1, ratio / box) : 1
      const w = `${Math.ceil(vw * scale)}vw`
      return media ? `${media} ${w}` : w
    })
    .join(', ')
}

type Props = {
  resource?: number | MediaDoc | null
  /** Fill the positioned parent (object-fit is set by the caller's CSS). */
  fill?: boolean
  className?: string
  style?: CSSProperties
  /**
   * Responsive size hint for next/image, e.g. "(max-width: 900px) 100vw, 50vw", or CoverSize entries for a
   * `fill` photo whose box can be narrower than the photo (banners, tall tiles): see `coverSizes`.
   */
  sizes?: string | CoverSize[]
  priority?: boolean
  /** Use when the image is decorative and the alt text should be empty. */
  decorative?: boolean
  alt?: string
}

export const isMediaDoc = (r: Props['resource']): r is MediaDoc => Boolean(r && typeof r === 'object')
export const isVideo = (r: Props['resource']) => isMediaDoc(r) && Boolean(r.mimeType?.startsWith('video'))

/** An image from the Media collection. SVGs are served as-is; other images via next/image. */
export function Media({ resource, fill, className, style, sizes: sizesProp, priority, decorative, alt }: Props) {
  if (!isMediaDoc(resource) || !resource.url) return null
  const sizes = Array.isArray(sizesProp) ? coverSizes(resource, sizesProp) : sizesProp
  const altText = decorative ? '' : (alt ?? resource.alt ?? '')
  // A focal point moved off the centre wins over the section's own crop; one left at the centre (50/50,
  // Payload's default) lets the section's CSS object-position apply (e.g. banner 50% 40%, call-to-action right).
  const centred = resource.focalX === 50 && resource.focalY === 50
  const focal =
    resource.focalX != null && resource.focalY != null && !centred
      ? { objectPosition: `${resource.focalX}% ${resource.focalY}%` }
      : null

  if (resource.mimeType === 'image/svg+xml') {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={resource.url}
        alt={altText}
        className={className}
        style={style}
        width={resource.width ?? undefined}
        height={resource.height ?? undefined}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
      />
    )
  }

  if (fill) {
    return (
      <Image
        src={resource.url}
        alt={altText}
        fill
        sizes={sizes ?? '100vw'}
        priority={priority}
        className={className}
        style={{ ...focal, ...style }}
      />
    )
  }

  return (
    <Image
      src={resource.url}
      alt={altText}
      width={resource.width ?? 1600}
      height={resource.height ?? 900}
      sizes={sizes ?? '100vw'}
      priority={priority}
      className={className}
      style={{ ...focal, ...style }}
    />
  )
}
