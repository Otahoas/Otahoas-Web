import type { Block } from 'payload'

export const InstagramFeed: Block = {
  slug: 'instagramFeed',
  interfaceName: 'InstagramFeedBlock',
  labels: {
    singular: 'Instagram Feed',
    plural: 'Instagram Feeds',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      localized: true,
      admin: {
        description: 'Optional title shown above the posts',
      },
    },
    {
      name: 'limit',
      type: 'select',
      defaultValue: '8',
      options: [
        { label: '4', value: '4' },
        { label: '6', value: '6' },
        { label: '8', value: '8' },
        { label: '12', value: '12' },
      ],
      admin: {
        description:
          'How many of the latest posts to show. The token is set in Globals → Instagram.',
      },
    },
  ],
}
