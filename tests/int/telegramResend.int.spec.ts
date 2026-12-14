import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { resendRefusal } from '@/endpoints/resendTelegram'
import { sendTelegramMessageWithResult } from '@/utilities/telegram'

const ok = (messageId: number) =>
  new Response(JSON.stringify({ ok: true, result: { message_id: messageId, chat: { id: 1 } } }))

const networkError = () =>
  Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNRESET' } })

describe('sendTelegramMessageWithResult', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'token')
    vi.stubEnv('TELEGRAM_CHAT_ID', '-100')
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('retries a dropped connection and returns the message id', async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(networkError()).mockResolvedValueOnce(ok(42))
    vi.stubGlobal('fetch', fetchMock)

    const result = sendTelegramMessageWithResult({ text: 'hi', topicId: '7' })
    await vi.runAllTimersAsync()

    expect(await result).toEqual({ success: true, messageId: 42 })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('gives up after three attempts and names the network cause', async () => {
    const fetchMock = vi.fn().mockRejectedValue(networkError())
    vi.stubGlobal('fetch', fetchMock)

    const result = sendTelegramMessageWithResult({ text: 'hi' })
    await vi.runAllTimersAsync()

    expect(await result).toEqual({
      success: false,
      error: 'TypeError: fetch failed: ECONNRESET (after 3 attempts)',
    })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('does not retry when Telegram answers with a refusal', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ ok: false, description: 'Bad Request: thread not found' })),
      )
    vi.stubGlobal('fetch', fetchMock)

    const result = await sendTelegramMessageWithResult({ text: 'hi' })

    expect(result).toEqual({ success: false, error: 'Bad Request: thread not found' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('resendRefusal', () => {
  const now = new Date('2026-12-11T12:00:00Z')
  const failed = {
    emailStatus: 'failed' as const,
    telegramMessageId: null,
    status: 'pending' as const,
    createdAt: '2026-12-11T11:59:30Z',
  }

  it('allows a pending request whose Telegram send failed', () => {
    expect(resendRefusal(failed, now)).toBeNull()
  })

  it('refuses a request that already has a Telegram message', () => {
    expect(resendRefusal({ ...failed, telegramMessageId: '6600' }, now)).toMatch(/already reached/)
    expect(resendRefusal({ ...failed, emailStatus: 'sent' }, now)).toMatch(/already reached/)
  })

  it('refuses a request that has been decided', () => {
    expect(resendRefusal({ ...failed, status: 'accepted' }, now)).toMatch(/already been decided/)
  })

  it('waits before resending one that may still be in flight', () => {
    expect(resendRefusal({ ...failed, emailStatus: 'pending' }, now)).toMatch(/still being sent/)
    expect(
      resendRefusal({ ...failed, emailStatus: 'pending', createdAt: '2026-12-11T11:50:00Z' }, now),
    ).toBeNull()
  })
})
