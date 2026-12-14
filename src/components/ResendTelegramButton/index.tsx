'use client'

import { Button, toast, useDocumentInfo } from '@payloadcms/ui'
import React, { useState } from 'react'

/**
 * Shown on a reservation request whose Telegram message never went out.
 * Posts it to the keyholders' topic with its Accept/Decline buttons, then does
 * what the original submission would have done: calendar, sheet and the
 * "received" email to the requester.
 */
export const ResendTelegramButton: React.FC = () => {
  const { id } = useDocumentInfo()
  const [sending, setSending] = useState(false)

  if (!id) return null

  const resend = async () => {
    setSending(true)

    try {
      const response = await fetch(`/api/access-request-submissions/${id}/resend-telegram`, {
        method: 'POST',
        credentials: 'include',
      })
      const data = (await response.json().catch(() => ({}))) as { error?: string }

      if (!response.ok) {
        toast.error(data.error || `Resend failed (${response.status})`)
        setSending(false)
        return
      }

      toast.success('Sent to Telegram')
      // The submission changed on the server; reload so the form shows it.
      window.location.reload()
    } catch (error) {
      toast.error(`Resend failed: ${String(error)}`)
      setSending(false)
    }
  }

  return (
    <div className="field-type" style={{ marginBottom: 'var(--base)' }}>
      <p style={{ marginBottom: 'calc(var(--base) / 2)' }}>
        This request never reached Telegram, so no keyholder has seen it. Resending posts it to the
        topic with its Accept/Decline buttons, adds it to the calendar and sheet, and emails the
        requester that it was received.
      </p>
      <Button buttonStyle="primary" disabled={sending} onClick={resend} size="medium">
        {sending ? 'Sending…' : 'Resend to Telegram'}
      </Button>
    </div>
  )
}
