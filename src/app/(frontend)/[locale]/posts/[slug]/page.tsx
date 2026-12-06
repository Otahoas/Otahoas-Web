import type { Metadata } from 'next'

import { RelatedPosts } from '@/blocks/RelatedPosts/Component'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { draftMode } from 'next/headers'
import React, { cache } from 'react'
import RichText from '@/components/RichText'
import { Media } from '@/components/Media'

import type { Post } from '@/payload-types'

import { generateMeta } from '@/utilities/generateMeta'
import PageClient from './page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { locales, type Locale } from '@/i18n/config'
import { setRequestLocale } from 'next-intl/server'
import { SetAlternateLinks } from '@/providers/AlternateLinks'
type Args = {
  params: Promise<{
    locale: string
    slug?: string
  }>
}

export default async function Post({ params: paramsPromise }: Args) {
  const { isEnabled: draft } = await draftMode()
  const { locale, slug = '' } = await paramsPromise

  setRequestLocale(locale)

  // Decode to support slugs with special characters
  const decodedSlug = decodeURIComponent(slug)
  const url = '/posts/' + decodedSlug
  const post = await queryPostBySlug({ slug: decodedSlug, locale: locale as Locale })
  const abstractText = post?.abstract

  if (!post) return <PayloadRedirects locale={locale as Locale} url={url} />

  const alternateLinks = await getAlternateSlugs({ id: post.id, currentLocale: locale as Locale })
  const lightHeroImage =
    post.heroImage && typeof post.heroImage !== 'string' ? post.heroImage : undefined
  const darkHeroImage =
    post.heroImageDark && typeof post.heroImageDark !== 'string' ? post.heroImageDark : undefined
  const hasBothHeroImages = Boolean(lightHeroImage && darkHeroImage)
  const heroImageToRender = lightHeroImage ?? darkHeroImage

  return (
    <article className="pt-16 pb-16">
      <PageClient />
      <SetAlternateLinks links={alternateLinks} />

      {/* Allows redirects for valid pages too */}
      <PayloadRedirects disableNotFound locale={locale as Locale} url={url} />

      {draft && <LivePreviewListener />}

      <div className="container">
        <div className="mx-auto max-w-[48rem] space-y-6">
          <h1 className="text-3xl md:text-5xl lg:text-6xl">{post.title}</h1>

          {abstractText && (
            <p className="text-lg leading-relaxed text-muted-foreground">{abstractText}</p>
          )}

          {heroImageToRender && (
            <div className="w-full overflow-hidden rounded-lg">
              {hasBothHeroImages ? (
                <>
                  <Media
                    resource={lightHeroImage}
                    className="h-full w-full dark:hidden"
                    imgClassName="h-full w-full object-contain"
                    priority
                  />
                  <Media
                    resource={darkHeroImage}
                    className="hidden h-full w-full dark:block"
                    imgClassName="h-full w-full object-contain"
                    priority
                  />
                </>
              ) : (
                <Media
                  resource={heroImageToRender}
                  className="h-full w-full"
                  imgClassName="h-full w-full object-contain"
                  priority
                />
              )}
            </div>
          )}

          {post.content && post.content.root?.children?.length > 0 && (
            <>
              <RichText data={post.content} enableGutter={false} />
            </>
          )}

          {post.relatedPosts && post.relatedPosts.length > 0 && (
            <RelatedPosts
              className="col-span-3 col-start-1 mt-12 max-w-[52rem] grid-rows-[2fr] lg:grid lg:grid-cols-subgrid"
              docs={post.relatedPosts.filter((post) => typeof post === 'object')}
              locale={locale as Locale}
            />
          )}
        </div>
      </div>
    </article>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { locale, slug = '' } = await paramsPromise
  // Decode to support slugs with special characters
  const decodedSlug = decodeURIComponent(slug)
  const post = await queryPostBySlug({ slug: decodedSlug, locale: locale as Locale })

  return generateMeta({ doc: post, locale: locale as Locale })
}

const getAlternateSlugs = cache(
  async ({ id, currentLocale }: { id: string | number; currentLocale: Locale }) => {
    const payload = await getPayload({ config: configPromise })
    const result: Partial<Record<Locale, string>> = {}

    for (const locale of locales) {
      if (locale === currentLocale) continue
      const doc = await payload.findByID({
        collection: 'posts',
        id,
        locale,
        select: { slug: true },
      })
      const slug = doc.slug as string
      result[locale] = `/${locale}/posts/${slug}`
    }

    return result
  },
)

const queryPostBySlug = cache(async ({ slug, locale }: { slug: string; locale: Locale }) => {
  const { isEnabled: draft } = await draftMode()

  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'posts',
    draft,
    locale,
    limit: 1,
    overrideAccess: draft,
    pagination: false,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  return result.docs?.[0] || null
})
