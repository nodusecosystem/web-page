// Contrato entre el chat (cliente) y /api/chat. Sin dependencias de servidor.

export const CHAT_ENDPOINT = '/api/chat'
export const MAX_USER_MESSAGES = 20
export const MAX_MESSAGE_CHARS = 500
export const MAX_ASSISTANT_CHARS = 4000
export const MAX_SUMMARY_CHARS = 160

export type ChatRole = 'user' | 'assistant'
export type ChatTurn = { role: ChatRole; content: string }
export type ChatRequest = { locale: string; messages: ChatTurn[] }

export type ChatAction = 'andrea' | 'booking'
export type ChatErrorCode = 'rate_limited' | 'limit' | 'failed'

/** Cada línea del stream (NDJSON) es uno de estos eventos. */
export type ChatEvent =
  | { type: 'text'; text: string }
  | { type: 'action'; action: ChatAction; summary?: string }
  | { type: 'error'; code: ChatErrorCode }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const ERROR_CODES: readonly string[] = ['rate_limited', 'limit', 'failed']
const ACTIONS: readonly string[] = ['andrea', 'booking']

export function parseChatEvent(line: string): ChatEvent | null {
  let value: unknown
  try {
    value = JSON.parse(line)
  } catch {
    return null
  }
  if (!isRecord(value)) return null
  if (value.type === 'text' && typeof value.text === 'string') {
    return { type: 'text', text: value.text }
  }
  if (value.type === 'action' && typeof value.action === 'string' && ACTIONS.includes(value.action)) {
    const summary = typeof value.summary === 'string' ? value.summary : undefined
    return { type: 'action', action: value.action as ChatAction, summary }
  }
  if (value.type === 'error' && typeof value.code === 'string' && ERROR_CODES.includes(value.code)) {
    return { type: 'error', code: value.code as ChatErrorCode }
  }
  return null
}

/** Valida el cuerpo de la petición: turnos alternos, empieza y termina en el usuario, dentro de los topes. */
export function parseChatRequest(body: unknown): ChatRequest | ChatErrorCode {
  if (!isRecord(body) || !Array.isArray(body.messages)) return 'failed'
  const locale = body.locale === 'en' ? 'en' : 'es'
  const messages: ChatTurn[] = []

  for (const [index, turn] of body.messages.entries()) {
    if (!isRecord(turn) || typeof turn.content !== 'string') return 'failed'
    const role: ChatRole = index % 2 === 0 ? 'user' : 'assistant'
    const content = turn.content.trim()
    const max = role === 'user' ? MAX_MESSAGE_CHARS : MAX_ASSISTANT_CHARS
    if (turn.role !== role || !content || content.length > max) return 'failed'
    messages.push({ role, content })
  }

  if (messages.length === 0 || messages.at(-1)?.role !== 'user') return 'failed'
  if (messages.filter((turn) => turn.role === 'user').length > MAX_USER_MESSAGES) return 'limit'
  return { locale, messages }
}
