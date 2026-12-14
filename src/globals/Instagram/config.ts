import type { GlobalConfig } from 'payload'

import { authenticated } from '@/access/authenticated'

/**
 * Settings and storage for the Instagram feed block. Only the access token is
 * edited by hand, once; everything else is written by the feed refresh
 * (src/utilities/instagram.ts).
 */
export const Instagram: GlobalConfig = {
  slug: 'instagram',
  label: 'Instagram',
  access: {
    // The token is a credential: admins only. The site reads it server-side.
    read: authenticated,
    update: authenticated,
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, context }) => {
        if (context.instagramRefresh) return data

        // A new token pasted by hand: start its renewal clock and fetch posts
        // with it on the next page view.
        if (data.accessToken !== originalDoc?.accessToken) {
          data.tokenRenewedAt = data.accessToken ? new Date().toISOString() : null
          data.fetchedAt = null
          data.lastError = null
        }

        return data
      },
    ],
  },
  fields: [
    {
      name: 'accessToken',
      type: 'text',
      admin: {
        description:
          'Long-lived token from the Meta developer app (Instagram API with Instagram Login). Paste it once: the site renews it by itself. Posts appear on the next page view.',
      },
    },
    {
      name: 'lastError',
      type: 'text',
      admin: {
        readOnly: true,
        description:
          'Why the last refresh failed, if it did. The site keeps showing the last posts it fetched. If this says the token is invalid, paste a new one.',
        condition: (data) => Boolean(data?.lastError),
      },
    },
    {
      type: 'collapsible',
      label: 'Stored feed (written automatically)',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'username',
          type: 'text',
          admin: { readOnly: true },
        },
        {
          name: 'fetchedAt',
          type: 'date',
          admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
        },
        {
          name: 'tokenRenewedAt',
          type: 'date',
          admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
        },
        {
          name: 'posts',
          type: 'json',
          admin: { readOnly: true },
        },
      ],
    },
  ],
}
