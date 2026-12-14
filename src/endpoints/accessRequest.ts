import type { PayloadHandler } from 'payload'
import { isTelegramConfigured } from '@/utilities/telegram'
import { formatDateFinnish, type AccessRequestBody } from '@/utilities/reservationMessage'
import { findOverlappingRequests, parseRange } from '@/utilities/reservationOverlap'
import { notifyKeyholders } from '@/utilities/reservationNotify'

export const accessRequestHandler: PayloadHandler = async (req) => {
  const { payload } = req

  // Only handle POST
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 })
  }

  try {
    const body = (await req.json?.()) as AccessRequestBody | undefined

    if (!body) {
      return Response.json({ error: 'Request body is required' }, { status: 400 })
    }

    // Validate required fields
    const requiredFields = [
      'targetId',
      'name',
      'email',
      'startDate',
      'endDate',
      'startTime',
      'endTime',
    ]
    const missingFields = requiredFields.filter((field) => !body[field as keyof AccessRequestBody])

    if (missingFields.length > 0) {
      return Response.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 },
      )
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(body.email)) {
      return Response.json({ error: 'Invalid email format' }, { status: 400 })
    }

    // Look up the target
    const target = await payload.findByID({
      collection: 'reservation-targets',
      id: body.targetId,
    })

    if (!target) {
      return Response.json({ error: 'Invalid target' }, { status: 400 })
    }

    if (!target.active) {
      return Response.json(
        { error: 'This target is not currently accepting requests' },
        { status: 400 },
      )
    }

    const language = body.language || 'fi'

    // Check if Telegram is configured
    if (!isTelegramConfigured()) {
      payload.logger.error('Telegram not configured')
      return Response.json({ error: 'Notification system not configured' }, { status: 500 })
    }

    // Check if target has a topic ID
    if (!target.telegramTopicId) {
      payload.logger.error(`No Telegram topic ID configured for target: ${target.emailPrefix}`)
      return Response.json(
        { error: 'This target has no configured notification channel' },
        { status: 500 },
      )
    }

    // Advisory overlap check. A clash never refuses the request -- two groups
    // can legitimately want the same room at once -- but the requester confirms
    // it, and the keyholder deciding it sees a marker on the message.
    let overlapWarning = false
    const range = parseRange(body)

    if (range) {
      const conflicts = await findOverlappingRequests({
        payload,
        targetId: target.id,
        range,
      })

      if (conflicts.length > 0) {
        if (!body.confirmOverlap) {
          return Response.json(
            {
              overlap: true,
              conflicts: conflicts.map((conflict) => ({
                status: conflict.status,
                startDate: formatDateFinnish(conflict.start.toISOString().slice(0, 10)),
                startTime: conflict.start.toTimeString().slice(0, 5),
                endTime: conflict.end.toTimeString().slice(0, 5),
              })),
            },
            { status: 409 },
          )
        }

        overlapWarning = true
      }
    }

    // Create submission record first, so a request survives a Telegram outage
    // and an admin can resend it from the submission.
    const submission = await payload.create({
      collection: 'access-request-submissions',
      data: {
        target: target.id,
        submitterName: body.name,
        submitterEmail: body.email,
        requestData: body,
        notificationSentTo: `Telegram topic ${target.telegramTopicId}`,
        sentAt: new Date().toISOString(),
        emailStatus: 'pending',
        status: 'pending',
        overlapWarning,
        telegramTopicId: target.telegramTopicId,
        sheetSyncStatus: 'not-written',
      },
    })

    const notified = await notifyKeyholders({ payload, submission, target })

    if (!notified.ok) {
      return Response.json(
        {
          success: false,
          error:
            language === 'fi'
              ? 'Viestin lähetys epäonnistui. Yritä myöhemmin uudelleen.'
              : 'Failed to send message. Please try again later.',
        },
        { status: 500 },
      )
    }

    return Response.json({
      success: true,
      message:
        language === 'fi'
          ? 'Käyttöpyyntö lähetetty onnistuneesti'
          : 'Access request sent successfully',
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    payload.logger.error(`Access request error: ${errorMessage}`)

    return Response.json({ error: 'An error occurred processing your request' }, { status: 500 })
  }
}

// Also export a GET handler for fetching active targets
export const reservationTargetsHandler: PayloadHandler = async (req) => {
  const { payload } = req

  try {
    const targets = await payload.find({
      collection: 'reservation-targets',
      where: {
        active: { equals: true },
      },
      sort: 'sortOrder',
      limit: 100,
    })

    return Response.json({
      targets: targets.docs,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    payload.logger.error(`Failed to fetch reservation targets: ${errorMessage}`)

    return Response.json({ error: 'Failed to fetch targets' }, { status: 500 })
  }
}

// GET handler for fetching calendar IDs from active reservation targets
export const reservationTargetCalendarsHandler: PayloadHandler = async (req) => {
  const { payload } = req

  try {
    const targets = await payload.find({
      collection: 'reservation-targets',
      where: {
        and: [{ active: { equals: true } }, { googleCalendarId: { exists: true } }],
      },
      sort: 'sortOrder',
      limit: 100,
    })

    // Filter out targets without calendar IDs and map to calendar data
    const calendars = targets.docs
      .filter((target) => target.googleCalendarId)
      .map((target) => ({
        googleCalendarId: target.googleCalendarId,
        calendarColor: target.calendarColor || '#3F51B5',
        labelFi: target.labelFi,
        labelEn: target.labelEn,
      }))

    return Response.json({
      calendars,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    payload.logger.error(`Failed to fetch reservation target calendars: ${errorMessage}`)

    return Response.json({ error: 'Failed to fetch calendars' }, { status: 500 })
  }
}
