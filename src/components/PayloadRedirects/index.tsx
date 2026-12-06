import type React from 'react'

import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { notFound, redirect } from 'next/navigation'

import type { Locale } from '@/i18n/config'
import { getCachedRedirects } from '@/utilities/getRedirects'

interface Props {
  disableNotFound?: boolean
  locale: Locale
  url: string
}

type ReferenceCollection = 'pages' | 'posts'

/** The document's slug in the visitor's language; slugs can differ per locale. */
const getLocalizedSlug = async (
  collection: ReferenceCollection,
  id: number,
  locale: Locale,
): Promise<string | null> => {
  const payload = await getPayload({ config: configPromise })

  try {
    const doc = await payload.findByID({
      collection,
      id,
      locale,
      depth: 0,
      select: { slug: true },
    })

    return doc?.slug || null
  } catch {
    // The referenced document was deleted.
    return null
  }
}

const buildPath = (collection: ReferenceCollection, slug: string, locale: Locale): string => {
  if (collection === 'posts') return `/${locale}/posts/${slug}`

  return slug === 'home' ? `/${locale}` : `/${locale}/${slug}`
}

/* This component helps us with SSR based dynamic redirects */
export const PayloadRedirects: React.FC<Props> = async ({ disableNotFound, locale, url }) => {
  const redirects = await getCachedRedirects()()

  // Addresses are matched without regard to case, like the pages themselves.
  const redirectItem = redirects.find((item) => item.from.toLowerCase() === url.toLowerCase())

  if (redirectItem) {
    if (redirectItem.to?.url) {
      redirect(redirectItem.to.url)
    }

    const reference = redirectItem.to?.reference

    if (reference) {
      const id = typeof reference.value === 'object' ? reference.value?.id : reference.value
      const slug = id ? await getLocalizedSlug(reference.relationTo, id, locale) : null

      if (slug) redirect(buildPath(reference.relationTo, slug, locale))
    }
  }

  if (disableNotFound) return null

  notFound()
}
