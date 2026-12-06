import createMiddleware from 'next-intl/middleware'
import { locales, defaultLocale } from './i18n/config'
import { type NextRequest, NextResponse } from 'next/server'

const internalOrigin = process.env.INTERNAL_SERVER_URL || 'http://localhost:3000'

const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always',
})

/** The lowercase path, or null when the path has no uppercase letters. */
const lowercasePath = (pathname: string): string | null => {
  let decoded: string
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return null
  }

  const lower = decoded.toLowerCase()

  return lower === decoded ? null : lower
}

export default async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname

  // Check Payload redirects before locale routing so redirect paths
  // are never locale-prefixed.
  try {
    const res = await fetch(new URL('/api/cached-redirects', internalOrigin), {
      next: { tags: ['redirects'] },
    })
    if (res.ok) {
      const redirects: { from: string; to?: { url?: string } }[] = await res.json()
      const match = redirects.find((r) => r.from.toLowerCase() === pathname.toLowerCase())
      if (match?.to?.url) {
        return NextResponse.redirect(match.to.url)
      }
    }
  } catch {
    // If the fetch fails, fall through to normal routing
  }

  // Slugs are always lowercase, so /fi/JMT11CD should reach /fi/jmt11cd rather
  // than a 404. Compared decoded: percent-encoding uses uppercase hex.
  const lowercased = lowercasePath(pathname)
  if (lowercased) {
    const url = req.nextUrl.clone()
    url.pathname = lowercased
    return NextResponse.redirect(url, 308)
  }

  return intlMiddleware(req)
}

export const config = {
  matcher: [
    // Match all pathnames except for
    // - /api, /admin, /_next, /_vercel, /next, /media, static files
    '/((?!api|admin|_next|_vercel|next|media|.*\\..*).*)',
  ],
}
