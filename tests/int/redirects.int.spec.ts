// @vitest-environment node
import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const redirects = [
  { from: '/start', to: { reference: { relationTo: 'pages', value: { id: 49 } }, url: null } },
  { from: '/kerhot', to: { reference: { relationTo: 'pages', value: 7 }, url: null } },
  { from: '/uutinen', to: { reference: { relationTo: 'posts', value: { id: 3 } }, url: null } },
  { from: '/tg', to: { type: 'custom', url: 'https://t.me/otahoas' } },
]

// Localized slugs per document: the same page has a different slug in English.
const slugs: Record<string, Record<string, string>> = {
  'pages:49': { fi: 'asukastoimikunta', en: 'residents-committee' },
  'pages:7': { fi: 'home', en: 'home' },
  'posts:3': { fi: 'tiedote', en: 'announcement' },
}

vi.mock('@payload-config', () => ({ default: {} }))

// Locale routing is next-intl's job and is not under test; let requests through.
vi.mock('next-intl/middleware', async () => {
  const { NextResponse } = await import('next/server')
  return { default: () => () => NextResponse.next() }
})

vi.mock('payload', () => ({
  getPayload: async () => ({
    findByID: async ({ collection, id, locale }: Record<string, string>) => {
      const slug = slugs[`${collection}:${id}`]?.[locale]
      if (!slug) throw new Error('Not Found')
      return { slug }
    },
  }),
}))

vi.mock('@/utilities/getRedirects', () => ({
  getCachedRedirects: () => async () => redirects,
}))

vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw Object.assign(new Error('NEXT_REDIRECT'), { url })
  },
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

const { PayloadRedirects } = await import('@/components/PayloadRedirects')
const { default: middleware } = await import('@/middleware')

const redirectTarget = async (props: Parameters<typeof PayloadRedirects>[0]) => {
  try {
    await PayloadRedirects(props)
  } catch (error) {
    return (error as { url?: string; message: string }).url ?? (error as Error).message
  }
  return null
}

describe('PayloadRedirects', () => {
  it('redirects to the slug in the visitor language', async () => {
    expect(await redirectTarget({ url: '/start', locale: 'fi' })).toBe('/fi/asukastoimikunta')
    expect(await redirectTarget({ url: '/start', locale: 'en' })).toBe('/en/residents-committee')
  })

  it('handles references stored as a bare id', async () => {
    expect(await redirectTarget({ url: '/kerhot', locale: 'en' })).toBe('/en')
  })

  it('builds post addresses', async () => {
    expect(await redirectTarget({ url: '/uutinen', locale: 'en' })).toBe('/en/posts/announcement')
  })

  it('matches the redirect source regardless of case', async () => {
    expect(await redirectTarget({ url: '/START', locale: 'fi' })).toBe('/fi/asukastoimikunta')
    expect(await redirectTarget({ url: '/TG', locale: 'fi' })).toBe('https://t.me/otahoas')
  })

  it('falls through to not found without a match', async () => {
    expect(await redirectTarget({ url: '/nothing', locale: 'fi' })).toBe('NEXT_NOT_FOUND')
    expect(await redirectTarget({ url: '/nothing', locale: 'fi', disableNotFound: true })).toBe(
      null,
    )
  })
})

describe('middleware', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(redirects)),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const run = (path: string) => middleware(new NextRequest(new URL(path, 'https://otahoas.fi')))

  it('sends uppercase addresses to the lowercase one, keeping the query', async () => {
    const res = await run('/fi/JMT11CD?ref=Poster')

    expect(res.status).toBe(308)
    expect(res.headers.get('location')).toBe('https://otahoas.fi/fi/jmt11cd?ref=Poster')
  })

  it('leaves lowercase addresses alone, even with percent-encoding', async () => {
    for (const path of ['/fi/jmt11cd', '/fi/s%C3%A4%C3%A4nn%C3%B6t']) {
      const res = await run(path)
      expect(res.status, path).not.toBe(308)
      expect(res.headers.get('location'), path).toBeNull()
    }
  })

  it('lowercases letters that are percent-encoded', async () => {
    const res = await run('/fi/S%C3%84%C3%84NN%C3%96T')

    expect(res.status).toBe(308)
    expect(res.headers.get('location')).toBe('https://otahoas.fi/fi/s%C3%A4%C3%A4nn%C3%B6t')
  })

  it('matches custom redirects regardless of case', async () => {
    const res = await run('/TG')

    expect(res.headers.get('location')).toBe('https://t.me/otahoas')
  })
})
