import type { Payload } from 'payload'

/**
 * The Instagram feed shown on the site.
 *
 * Everything is kept in the `instagram` global: the access token, the last
 * posts fetched and when. Pages render the stored posts and never wait for
 * Instagram; a refresh runs after the response when the posts are more than an
 * hour old. The token is renewed along the way, so once it is pasted in the
 * feed keeps going without anyone touching it.
 */

const GRAPH = 'https://graph.instagram.com'

/** How old the stored posts may get before a page view triggers a refresh. */
export const FEED_MAX_AGE_MS = 60 * 60 * 1000

/**
 * Tokens live 60 days and can be renewed once they are a day old. Renewing
 * weekly leaves seven weeks of slack for Instagram being down.
 */
export const TOKEN_RENEW_AFTER_MS = 7 * 24 * 60 * 60 * 1000

/** Instagram refuses to renew a token younger than this. */
const TOKEN_MIN_AGE_MS = 24 * 60 * 60 * 1000

/** Enough for any layout the block offers. */
export const POSTS_TO_KEEP = 24

export interface InstagramPost {
  id: string
  caption: string | null
  /** The image to show: the photo, the first image of a carousel, or a video's cover. */
  imageUrl: string
  permalink: string
  isVideo: boolean
  timestamp: string
}

export interface InstagramFeed {
  username: string | null
  posts: InstagramPost[]
}

interface MediaItem {
  id: string
  caption?: string
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM'
  media_url?: string
  thumbnail_url?: string
  permalink: string
  timestamp: string
}

interface GraphError {
  error?: { message?: string; code?: number }
}

const graphGet = async <T>(path: string, params: Record<string, string>): Promise<T> => {
  const url = new URL(path, GRAPH)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)

  const response = await fetch(url, { signal: AbortSignal.timeout(15_000), cache: 'no-store' })
  const data = (await response.json().catch(() => ({}))) as T & GraphError

  if (!response.ok || data.error) {
    throw new Error(data.error?.message || `Instagram answered ${response.status}`)
  }

  return data
}

export const toPost = (item: MediaItem): InstagramPost | null => {
  const isVideo = item.media_type === 'VIDEO'
  const imageUrl = isVideo ? item.thumbnail_url : item.media_url

  // A video without a cover image has nothing to show.
  if (!imageUrl) return null

  return {
    id: item.id,
    caption: item.caption ?? null,
    imageUrl,
    permalink: item.permalink,
    isVideo,
    timestamp: item.timestamp,
  }
}

export const fetchFeed = async (token: string): Promise<InstagramFeed> => {
  const [profile, media] = await Promise.all([
    graphGet<{ username?: string }>('/me', { fields: 'username', access_token: token }),
    graphGet<{ data?: MediaItem[] }>('/me/media', {
      fields: 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp',
      limit: String(POSTS_TO_KEEP),
      access_token: token,
    }),
  ])

  return {
    username: profile.username ?? null,
    posts: (media.data ?? []).map(toPost).filter((post): post is InstagramPost => post !== null),
  }
}

export const renewToken = async (token: string): Promise<string> => {
  const data = await graphGet<{ access_token?: string }>('/refresh_access_token', {
    grant_type: 'ig_refresh_token',
    access_token: token,
  })

  if (!data.access_token) throw new Error('Instagram returned no token')

  return data.access_token
}

export interface StoredInstagram {
  accessToken?: string | null
  tokenRenewedAt?: string | null
  username?: string | null
  posts?: unknown
  fetchedAt?: string | null
}

const ageMs = (iso: string | null | undefined, now: number): number =>
  iso ? now - new Date(iso).getTime() : Infinity

export const isFeedStale = (stored: StoredInstagram, now = Date.now()): boolean =>
  Boolean(stored.accessToken) && ageMs(stored.fetchedAt, now) > FEED_MAX_AGE_MS

export const shouldRenewToken = (stored: StoredInstagram, now = Date.now()): boolean => {
  const age = ageMs(stored.tokenRenewedAt, now)
  // Unknown age (Infinity) means the token was pasted before this was tracked;
  // renewing it is safe and starts the clock.
  return age > TOKEN_RENEW_AFTER_MS && (age === Infinity || age > TOKEN_MIN_AGE_MS)
}

export const readStoredFeed = (stored: StoredInstagram): InstagramFeed => ({
  username: stored.username ?? null,
  posts: Array.isArray(stored.posts) ? (stored.posts as InstagramPost[]) : [],
})

let refreshing: Promise<void> | null = null

/**
 * Fetch the latest posts and store them, renewing the token first when it is
 * due. Never throws: a failure is stored as lastError and the previous posts
 * stay in place, so the site keeps showing them. Concurrent calls share one run.
 */
export const refreshInstagram = (payload: Payload): Promise<void> => {
  refreshing ??= (async () => {
    const stored = (await payload.findGlobal({ slug: 'instagram', depth: 0 })) as StoredInstagram
    let token = stored.accessToken?.trim()

    if (!token) return

    const now = Date.now()
    const update: Record<string, unknown> = {}

    try {
      if (shouldRenewToken(stored, now)) {
        try {
          token = await renewToken(token)
          update.accessToken = token
          update.tokenRenewedAt = new Date(now).toISOString()
        } catch (error) {
          // The current token may still be good for weeks; fetch with it anyway.
          payload.logger.error(`Instagram token renewal failed: ${String(error)}`)
        }
      }

      const feed = await fetchFeed(token)

      Object.assign(update, {
        username: feed.username,
        posts: feed.posts,
        fetchedAt: new Date(now).toISOString(),
        lastError: null,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      payload.logger.error(`Instagram feed refresh failed: ${message}`)

      // Wait a full interval before retrying, so a broken token does not mean
      // a request to Instagram on every page view.
      Object.assign(update, { fetchedAt: new Date(now).toISOString(), lastError: message })
    }

    await payload.updateGlobal({
      slug: 'instagram',
      data: update,
      context: { instagramRefresh: true },
    })
  })()
    .catch((error) => {
      payload.logger.error(`Instagram feed refresh failed: ${String(error)}`)
    })
    .finally(() => {
      refreshing = null
    })

  return refreshing
}
