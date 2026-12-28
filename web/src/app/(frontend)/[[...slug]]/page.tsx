import type { Metadata } from 'next'
import { draftMode } from 'next/headers'
import { notFound, redirect } from 'next/navigation'

import { RenderBlocks } from '@/blocks/RenderBlocks'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { getAllPagePaths, getPageByPath, pathFromSegments } from '@/lib/payload'
import { buildWithoutDb } from '@/lib/siteEnv'
import type { Media } from '@/payload-types'

import { EmptyPage } from './EmptyPage'

type Props = { params: Promise<{ slug?: string[] }> }

export async function generateStaticParams() {
  if (buildWithoutDb) return []
  try {
    const paths = await getAllPagePaths()
    return paths.map((p) => ({ slug: p === '/' ? [] : p.slice(1).split('/') }))
  } catch {
    // database not reachable at build time: pages render on first request instead
    return []
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getPageByPath(pathFromSegments(slug))
  if (!page) return {}
  const image = typeof page.meta?.image === 'object' ? (page.meta.image as Media | null) : null
  const title = page.meta?.title || `${page.title} | PLG Acachet`
  return {
    title: { absolute: title },
    description: page.meta?.description || undefined,
    alternates: { canonical: page.path || '/' },
    openGraph: {
      title,
      description: page.meta?.description || undefined,
      url: page.path || '/',
      ...(image?.url ? { images: [image.url] } : {}),
    },
    // read by the footer's CSS (the footer sits outside the page content): About Us style footer
    ...(page.footerStyle === 'aboutUs' ? { other: { 'footer-style': 'about-us' } } : {}),
  }
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  const page = await getPageByPath(pathFromSegments(slug))
  if (!page) notFound()
  // a page can forward visitors to another one (e.g. /legal → /legal/terms)
  const forward = typeof page.forwardTo === 'object' ? page.forwardTo?.path : null
  if (forward && forward !== page.path) redirect(forward)
  const { isEnabled: preview } = await draftMode()

  return (
    <>
      {preview && <LivePreviewListener />}
      {page.layout?.length ? <RenderBlocks blocks={page.layout} page={page} /> : <EmptyPage title={page.title} />}
    </>
  )
}
