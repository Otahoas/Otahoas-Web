// @vitest-environment node
import type { Payload } from 'payload'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  FEED_MAX_AGE_MS,
  isFeedStale,
  refreshInstagram,
  shouldRenewToken,
  toPost,
  TOKEN_RENEW_AFTER_MS,
  type StoredInstagram,
} from '@/utilities/instagram'

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.parse('2026-12-06T12:00:00Z')
const ago = (ms: number) => new Date(NOW - ms).toISOString()

const media = [
  {
    id: '1',
    caption: 'Kerhohuone',
    media_type: 'IMAGE',
    media_url: 'https://scontent.cdninstagram.com/1.jpg',
    permalink: 'https://www.instagram.com/p/1/',
    timestamp: '2026-12-05T10:00:00+0000',
  },
  {
    id: '2',
    media_type: 'VIDEO',
    media_url: 'https://scontent.cdninstagram.com/2.mp4',
    thumbnail_url: 'https://scontent.cdninstagram.com/2.jpg',
    permalink: 'https://www.instagram.com/reel/2/',
    timestamp: '2026-12-04T10:00:00+0000',
  },
  {
    id: '3',
    media_type: 'VIDEO',
    permalink: 'https://www.instagram.com/reel/3/',
    timestamp: '2026-12-03T10:00:00+0000',
  },
]

/** A Payload stand-in holding the global in memory. */
const fakePayload = (stored: StoredInstagram) => {
  const state = { ...stored } as Record<string, unknown>
  const payload = {
    findGlobal: vi.fn(async () => ({ ...state })),
    updateGlobal: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
      Object.assign(state, data)
      return state
    }),
    logger: { error: vi.fn() },
  }
  return { payload: payload as unknown as Payload, state, mock: payload }
}

type Route = (url: URL) => { status?: number; body: unknown }

const stubInstagram = (route: Route) => {
  const calls: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: URL) => {
      const url = new URL(input)
      calls.push(url.pathname)
      const { status = 200, body } = route(url)
      return Response.json(body, { status })
    }),
  )
  return calls
}

const healthy: Route = (url) => {
  if (url.pathname === '/me') return { body: { username: 'otahoas' } }
  if (url.pathname === '/me/media') return { body: { data: media } }
  if (url.pathname === '/refresh_access_token') return { body: { access_token: 'renewed' } }
  return { status: 404, body: {} }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('toPost', () => {
  it('uses the cover image for videos and skips videos without one', () => {
    expect(toPost(media[0] as never)?.imageUrl).toBe('https://scontent.cdninstagram.com/1.jpg')
    expect(toPost(media[1] as never)).toMatchObject({
      imageUrl: 'https://scontent.cdninstagram.com/2.jpg',
      isVideo: true,
    })
    expect(toPost(media[2] as never)).toBeNull()
  })
})

describe('schedule', () => {
  it('refreshes posts older than an hour, only with a token', () => {
    expect(isFeedStale({ accessToken: 't', fetchedAt: ago(FEED_MAX_AGE_MS - 1000) }, NOW)).toBe(
      false,
    )
    expect(isFeedStale({ accessToken: 't', fetchedAt: ago(FEED_MAX_AGE_MS + 1000) }, NOW)).toBe(
      true,
    )
    expect(isFeedStale({ accessToken: 't', fetchedAt: null }, NOW)).toBe(true)
    expect(isFeedStale({ accessToken: null, fetchedAt: null }, NOW)).toBe(false)
  })

  it('renews the token weekly, and a token of unknown age right away', () => {
    expect(shouldRenewToken({ tokenRenewedAt: ago(2 * DAY) }, NOW)).toBe(false)
    expect(shouldRenewToken({ tokenRenewedAt: ago(TOKEN_RENEW_AFTER_MS + DAY) }, NOW)).toBe(true)
    expect(shouldRenewToken({ tokenRenewedAt: null }, NOW)).toBe(true)
  })
})

describe('refreshInstagram', () => {
  it('stores the latest posts and username', async () => {
    stubInstagram(healthy)
    const { payload, state } = fakePayload({ accessToken: 'tok', tokenRenewedAt: ago(DAY) })

    await refreshInstagram(payload)

    expect(state.username).toBe('otahoas')
    expect((state.posts as { id: string }[]).map((p) => p.id)).toEqual(['1', '2'])
    expect(state.fetchedAt).toBe(new Date(NOW).toISOString())
    expect(state.lastError).toBeNull()
    expect(state.accessToken).toBe('tok')
  })

  it('renews a week-old token before fetching, and fetches with the new one', async () => {
    const tokensUsed: string[] = []
    stubInstagram((url) => {
      tokensUsed.push(url.searchParams.get('access_token') ?? '')
      return healthy(url)
    })
    const { payload, state } = fakePayload({ accessToken: 'old', tokenRenewedAt: ago(8 * DAY) })

    await refreshInstagram(payload)

    expect(state.accessToken).toBe('renewed')
    expect(state.tokenRenewedAt).toBe(new Date(NOW).toISOString())
    expect(tokensUsed[0]).toBe('old')
    expect(tokensUsed.slice(1)).toEqual(['renewed', 'renewed'])
  })

  it('still fetches with the old token when renewal fails', async () => {
    stubInstagram((url) =>
      url.pathname === '/refresh_access_token'
        ? { status: 500, body: { error: { message: 'temporarily unavailable' } } }
        : healthy(url),
    )
    const { payload, state } = fakePayload({ accessToken: 'old', tokenRenewedAt: ago(8 * DAY) })

    await refreshInstagram(payload)

    expect(state.accessToken).toBe('old')
    expect((state.posts as unknown[]).length).toBe(2)
    expect(state.lastError).toBeNull()
  })

  it('keeps the previous posts and records the error when Instagram fails', async () => {
    stubInstagram(() => ({
      status: 400,
      body: { error: { message: 'Error validating access token', code: 190 } },
    }))
    const previous = [{ id: 'old-post' }]
    const { payload, state } = fakePayload({
      accessToken: 'bad',
      tokenRenewedAt: ago(DAY),
      posts: previous,
    })

    await refreshInstagram(payload)

    expect(state.posts).toEqual(previous)
    expect(state.lastError).toBe('Error validating access token')
    // Marked as tried, so the next attempt waits an hour instead of every page view.
    expect(state.fetchedAt).toBe(new Date(NOW).toISOString())
  })

  it('does nothing without a token', async () => {
    const calls = stubInstagram(healthy)
    const { payload, mock } = fakePayload({ accessToken: null })

    await refreshInstagram(payload)

    expect(calls).toEqual([])
    expect(mock.updateGlobal).not.toHaveBeenCalled()
  })

  it('shares one run between concurrent page views', async () => {
    const calls = stubInstagram(healthy)
    const { payload } = fakePayload({ accessToken: 'tok', tokenRenewedAt: ago(DAY) })

    await Promise.all([refreshInstagram(payload), refreshInstagram(payload)])

    expect(calls.filter((path) => path === '/me/media')).toHaveLength(1)
  })
})
