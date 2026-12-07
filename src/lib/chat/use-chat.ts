'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { PanelMessage } from '@/components/chat/types'
import type { DemoCard } from '@/lib/chat/demos/cards'
import type { DemoId } from '@/lib/chat/demos/data'
import {
  CHAT_ENDPOINT,
  MAX_ASSISTANT_CHARS,
  MAX_USER_MESSAGES,
  parseChatEvent,
  type ChatErrorCode,
  type ChatEvent,
  type ChatTurn,
} from '@/lib/chat/protocol'

const ACTION_NOTES = {
  andrea: '(Mostré el botón para hablar con Andrea por WhatsApp)',
  booking: '(Mostré el agendador de la llamada de diagnóstico)',
  demo: '(Mostré el botón para probar las demos de bots)',
} as const

/** Lo que mostraron las tarjetas, en texto, para que el modelo lo recuerde en el siguiente turno. */
function cardNote(card: DemoCard): string {
  switch (card.kind) {
    case 'products':
      return `Productos: ${card.items.map((item) => `${item.id} ${item.name} ${item.price}`).join('; ')}`
    case 'shipping':
      return `Envío a ${card.city}: ${card.cost} (${card.days})`
    case 'order':
      return `Pedido creado: total ${card.total}`
    case 'slots':
      return `Horarios: ${card.days.flatMap((day) => day.slots.map((slot) => `${day.label} ${slot.time}=${slot.start}`)).join('; ')}`
    case 'quote':
      return `Cotización ${card.service}: ${card.min}-${card.max}, calificado ${String(card.qualified)}`
    case 'booked':
      return `Agendado: ${card.service}, ${card.when}`
    case 'lead':
      return `Lead registrado: ${card.name}`
  }
}

function replyText(message: PanelMessage): string {
  const notes = (message.cards ?? []).map(cardNote)
  if (message.action) notes.push(ACTION_NOTES[message.action])
  const note = notes.length > 0 ? `\n(${notes.join(' | ')})` : ''
  return `${message.content.trim()}${note}`.trim().slice(0, MAX_ASSISTANT_CHARS)
}

/** Historial para la API: pares completos usuario/asistente, sin respuestas fallidas. */
export function toTurns(messages: readonly PanelMessage[]): ChatTurn[] {
  const turns: ChatTurn[] = []
  for (let index = 0; index + 1 < messages.length; index += 2) {
    const [user, assistant] = [messages[index], messages[index + 1]]
    const reply = replyText(assistant)
    if (!reply) continue
    turns.push({ role: 'user', content: user.content }, { role: 'assistant', content: reply })
  }
  return turns
}

function applyEvent(message: PanelMessage, event: ChatEvent): PanelMessage {
  if (event.type === 'text') return { ...message, content: message.content + event.text }
  if (event.type === 'action') return { ...message, action: event.action, summary: event.summary }
  if (event.type === 'card') return { ...message, cards: [...(message.cards ?? []), event.card] }
  return message
}

async function readError(response: Response): Promise<ChatErrorCode> {
  const payload: unknown = await response.json().catch(() => null)
  const event = payload ? parseChatEvent(JSON.stringify(payload)) : null
  return event?.type === 'error' ? event.code : 'failed'
}

export function useChat(locale: string, bot?: DemoId) {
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
          body: JSON.stringify({ locale, messages: history, bot }),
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
    [bot, limitReached, locale, messages, streaming],
  )

  return { messages, streaming, error, limitReached, send }
}
