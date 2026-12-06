'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { PanelMessage } from '@/components/chat/types'
import {
  CHAT_ENDPOINT,
  MAX_USER_MESSAGES,
  parseChatEvent,
  type ChatErrorCode,
  type ChatEvent,
  type ChatTurn,
} from '@/lib/chat/protocol'

const ACTION_NOTES = {
  andrea: '(Mostré el botón para hablar con Andrea por WhatsApp)',
  booking: '(Mostré el agendador de la llamada de diagnóstico)',
} as const

/** Historial para la API: pares completos usuario/asistente, sin respuestas fallidas. */
export function toTurns(messages: readonly PanelMessage[]): ChatTurn[] {
  const turns: ChatTurn[] = []
  for (let index = 0; index + 1 < messages.length; index += 2) {
    const [user, assistant] = [messages[index], messages[index + 1]]
    const reply = assistant.content.trim() || (assistant.action ? ACTION_NOTES[assistant.action] : '')
    if (!reply) continue
    turns.push({ role: 'user', content: user.content }, { role: 'assistant', content: reply })
  }
  return turns
}

function applyEvent(message: PanelMessage, event: ChatEvent): PanelMessage {
  if (event.type === 'text') return { ...message, content: message.content + event.text }
  if (event.type === 'action') return { ...message, action: event.action, summary: event.summary }
  return message
}

async function readError(response: Response): Promise<ChatErrorCode> {
  const payload: unknown = await response.json().catch(() => null)
  const event = payload ? parseChatEvent(JSON.stringify(payload)) : null
  return event?.type === 'error' ? event.code : 'failed'
}

export function useChat(locale: string) {
  const [messages, setMessages] = useState<PanelMessage[]>([])
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState<ChatErrorCode | null>(null)
  const nextId = useRef(0)
  const controller = useRef<AbortController | null>(null)

  useEffect(() => () => controller.current?.abort(), [])

  const userCount = messages.filter((message) => message.role === 'user').length
  const limitReached = userCount >= MAX_USER_MESSAGES

  const updateLast = (update: (message: PanelMessage) => PanelMessage) =>
    setMessages((current) => [...current.slice(0, -1), update(current.at(-1) as PanelMessage)])

  const send = useCallback(
    async (text: string) => {
      const content = text.trim()
      if (!content || streaming) return
      if (limitReached) {
        setError('limit')
        return
      }
      const user: PanelMessage = { id: nextId.current++, role: 'user', content }
      const assistant: PanelMessage = { id: nextId.current++, role: 'assistant', content: '' }
      const history = [...toTurns(messages), { role: 'user' as const, content }]
      setMessages((current) => [...current, user, assistant])
      setError(null)
      setStreaming(true)
      controller.current = new AbortController()

      try {
        const response = await fetch(CHAT_ENDPOINT, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ locale, messages: history }),
          signal: controller.current.signal,
        })
        if (!response.ok || !response.body) {
          setError(await readError(response))
          return
        }
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''
          for (const raw of lines) {
            const event = parseChatEvent(raw)
            if (event?.type === 'error') setError(event.code)
            else if (event) updateLast((message) => applyEvent(message, event))
          }
        }
      } catch (caught) {
        if (!(caught instanceof DOMException && caught.name === 'AbortError')) setError('failed')
      } finally {
        setStreaming(false)
      }
    },
    [limitReached, locale, messages, streaming],
  )

  return { messages, streaming, error, limitReached, send }
}
