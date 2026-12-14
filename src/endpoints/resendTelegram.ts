import type { PayloadHandler } from 'payload'

import type { AccessRequestSubmission, ReservationTarget } from '@/payload-types'
import { notifyKeyholders } from '@/utilities/reservationNotify'

/** A submission still marked pending this long after it was saved has stalled, not stuck in flight. */
const STALLED_AFTER_MS = 2 * 60 * 1000

/**
 * Explain why a submission cannot be resent, or return null if it can.
 *
 * Only a request whose Telegram message never went out qualifies: resending
 * one that did would put a second set of buttons in the topic.
 */
export const resendRefusal = (
  submission: Pick<
    AccessRequestSubmission,
    'emailStatus' | 'telegramMessageId' | 'status' | 'createdAt'
  >,
  now: Date = new Date(),
): string | null => {
  if (submission.telegramMessageId || submission.emailStatus === 'sent') {
    return 'This request already reached Telegram'
  }

  if (submission.status && submission.status !== 'pending') {
    return 'This request has already been decided'
  }

  if (
    submission.emailStatus !== 'failed' &&
    now.getTime() - new Date(submission.createdAt).getTime() < STALLED_AFTER_MS
  ) {
    return 'This request is still being sent. Try again in a couple of minutes.'
  }

  return null
}

/** POST /api/access-request-submissions/:id/resend-telegram */
export const resendTelegramHandler: PayloadHandler = async (req) => {
  const { payload, user } = req

  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const id = req.routeParams?.id as string | undefined

  if (!id) {
    return Response.json({ error: 'Missing submission id' }, { status: 400 })
  }

  let submission: AccessRequestSubmission

  try {
    submission = await payload.findByID({
      collection: 'access-request-submissions',
      id,
      depth: 1,
      user,
      overrideAccess: false,
    })
  } catch {
    return Response.json({ error: 'Submission not found' }, { status: 404 })
  }

  const refusal = resendRefusal(submission)

  if (refusal) {
    return Response.json({ error: refusal }, { status: 409 })
  }

  const target = submission.target as ReservationTarget | number

  if (!target || typeof target !== 'object') {
    return Response.json({ error: 'Reservation target not found' }, { status: 400 })
  }

  payload.logger.info(`${user.email} is resending reservation ${submission.id} to Telegram`)

  const notified = await notifyKeyholders({ payload, submission, target })

  if (!notified.ok) {
    return Response.json(
      { error: `Telegram refused or was unreachable: ${notified.error}` },
      { status: 502 },
    )
  }

  return Response.json({ success: true })
}
