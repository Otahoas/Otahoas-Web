import React, { Fragment } from 'react'

import type { Page } from '@/payload-types'
import type { Locale } from '@/i18n/config'

import { ArchiveBlock } from '@/blocks/ArchiveBlock/Component'
import { CallToActionBlock } from '@/blocks/CallToAction/Component'
import { ContentBlock } from '@/blocks/Content/Component'
import { FormBlock } from '@/blocks/Form/Component'
import { MediaBlock } from '@/blocks/MediaBlock/Component'
import { CalendarEmbedBlock } from '@/blocks/CalendarEmbed/Component'
import { AccessRequestFormBlock } from '@/blocks/AccessRequestForm/Component'
import { CommitteeBlock } from '@/blocks/Committee/Component'
import { ContactInfoBlock } from '@/blocks/ContactInfo/Component'
import { TilatBlock } from '@/blocks/Tilat/Component'
import { ImageScrollerBlock } from '@/blocks/ImageScroller/Component'
import { ContentWithBannerBlock } from '@/blocks/ContentWithBanner/Component'
import { PostsCarouselBlock } from '@/blocks/PostsCarousel/Component'
import { InstagramFeedBlock } from '@/blocks/InstagramFeed/Component'

const blockComponents = {
  archive: ArchiveBlock,
  content: ContentBlock,
  cta: CallToActionBlock,
  formBlock: FormBlock,
  mediaBlock: MediaBlock,
  calendarEmbed: CalendarEmbedBlock,
  accessRequestForm: AccessRequestFormBlock,
  committee: CommitteeBlock,
  contactInfo: ContactInfoBlock,
  tilat: TilatBlock,
  imageScroller: ImageScrollerBlock,
  contentWithBanner: ContentWithBannerBlock,
  postsCarousel: PostsCarouselBlock,
  instagramFeed: InstagramFeedBlock,
}

export const RenderBlocks: React.FC<{
  blocks: Page['layout'][0][]
  locale?: Locale
}> = (props) => {
  const { blocks, locale } = props

  const hasBlocks = blocks && Array.isArray(blocks) && blocks.length > 0

  if (hasBlocks) {
    return (
      <Fragment>
        {blocks.map((block, index) => {
          const { blockType } = block

          if (blockType && blockType in blockComponents) {
            const Block = blockComponents[blockType]

            if (Block) {
              return (
                <div className="my-16" key={index}>
                  {/* @ts-expect-error there may be some mismatch between the expected types here */}
                  <Block {...block} disableInnerContainer locale={locale} />
                </div>
              )
            }
          }
          return null
        })}
      </Fragment>
    )
  }

  return null
}
