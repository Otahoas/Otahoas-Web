import configPromise from '@payload-config'
import Image from 'next/image'
import { after } from 'next/server'
import { getPayload } from 'payload'
import React from 'react'

import type { Locale } from '@/i18n/config'
import type { InstagramFeedBlock as InstagramFeedBlockProps } from '@/payload-types'
import {
  isFeedStale,
  readStoredFeed,
  refreshInstagram,
  type StoredInstagram,
} from '@/utilities/instagram'

const followText: Record<Locale, string> = {
  fi: 'Seuraa meitä Instagramissa',
  en: 'Follow us on Instagram',
}

const shorten = (text: string, max: number): string =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text

export const InstagramFeedBlock: React.FC<InstagramFeedBlockProps & { locale?: Locale }> = async ({
  title,
  limit,
  locale = 'fi',
}) => {
  const payload = await getPayload({ config: configPromise })
  const stored = (await payload.findGlobal({ slug: 'instagram', depth: 0 })) as StoredInstagram

  // Show what is stored now; fetch newer posts after the response is sent,
  // so no visitor waits on Instagram.
  if (isFeedStale(stored)) {
    after(() => refreshInstagram(payload))
  }

  const { username, posts } = readStoredFeed(stored)
  const shown = posts.slice(0, Number(limit) || 8)

  if (!shown.length) return null

  const profileUrl = `https://www.instagram.com/${username ?? 'otahoas'}/`

  return (
    <div className="container">
      {title && <h2 className="mb-6">{title}</h2>}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((post) => (
          <li key={post.id}>
            <a
              href={post.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block aspect-square overflow-hidden rounded-lg bg-muted"
            >
              <Image
                src={post.imageUrl}
                alt={post.caption ? shorten(post.caption, 120) : 'Instagram'}
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              {post.isVideo && (
                <span
                  aria-hidden
                  className="absolute top-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white"
                >
                  ▶
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>

      <p className="mt-4">
        <a href={profileUrl} target="_blank" rel="noopener noreferrer" className="font-medium">
          {followText[locale] ?? followText.fi}
          {username ? ` @${username}` : ''}
        </a>
      </p>
    </div>
  )
}
