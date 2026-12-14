import type { Payload } from 'payload'

import type { AccessRequestSubmission, ReservationTarget } from '@/payload-types'
import { syncAndRecordCalendar } from '@/utilities/reservationCalendar'
import { sendReservationEmail } from '@/utilities/reservationEmail'
import {
  buildDecisionKeyboard,
  buildRequestMessage,
  type AccessRequestBody,
} from '@/utilities/reservationMessage'
import { recordPendingReservation } from '@/utilities/reservationSheet'
import { sendTelegramMessageWithResult } from '@/utilities/telegram'

/**
 * Post a saved submission to the keyholders' Telegram topic, then mirror it to
 * the calendar and the sheet and confirm receipt to the requester.
 *
 * Used both when a request first arrives and when an admin resends one whose
 * Telegram message never went out. Only the Telegram step can fail the call:
 * without that message nobody can decide the request, while the calendar,
 * sheet and email record their own failures on the submission.
 */
export const notifyKeyholders = async (args: {
  payload: Payload
  submission: AccessRequestSubmission
  target: ReservationTarget
}): Promise<{ ok: true } | { ok: false; error: string }> => {
  const { payload, submission, target } = args

  const sent = target.telegramTopicId
    ? await sendTelegramMessageWithResult({
        text: buildRequestMessage((submission.requestData ?? {}) as AccessRequestBody, target, {
          overlapWarning: submission.overlapWarning,
        }),
        topicId: target.telegramTopicId,
        replyMarkup: buildDecisionKeyboard(submission.id),
      })
    : { success: false, error: `No Telegram topic ID configured for target: ${target.emailPrefix}` }

  if (!sent.success) {
    const error = sent.error || 'Failed to send Telegram message'

    await payload.update({
      collection: 'access-request-submissions',
      id: submission.id,
      data: { emailStatus: 'failed', errorMessage: error },
    })

    payload.logger.error(
      `Failed to send Telegram message for reservation ${submission.id}: ${error}`,
    )

    return { ok: false, error }
  }

  // Store the message ID so the webhook can edit this message on a decision
  await payload.update({
    collection: 'access-request-submissions',
    id: submission.id,
    data: {
      emailStatus: 'sent',
      errorMessage: null,
      notificationSentTo: `Telegram topic ${target.telegramTopicId}`,
      telegramTopicId: target.telegramTopicId,
      telegramMessageId: sent.messageId ? String(sent.messageId) : undefined,
    },
  })

  // The pending booking shows in the calendar at once, marked unconfirmed.
  await syncAndRecordCalendar({ payload, submission, target })

  // The sheet is a mirror, so a failure here must not fail the request.
  // A decision later appends the row if it turns out to be missing.
  try {
    const { rowNumber } = await recordPendingReservation({ submission, target })

    await payload.update({
      collection: 'access-request-submissions',
      id: submission.id,
      data: { sheetSyncStatus: 'written', sheetRowNumber: rowNumber },
    })
  } catch (error) {
    const sheetError = error instanceof Error ? error.message : String(error)

    payload.logger.error(
      `Failed to write pending reservation ${submission.id} to the sheet: ${sheetError}`,
    )

    await payload.update({
      collection: 'access-request-submissions',
      id: submission.id,
      data: { sheetSyncStatus: 'failed', sheetError },
    })
  }

  // A confirmation the request arrived. A failure is recorded on the
  // submission but does not fail the request, which already reached Telegram.
  await sendReservationEmail({ payload, submission, target, type: 'received' })

  return { ok: true }
}
