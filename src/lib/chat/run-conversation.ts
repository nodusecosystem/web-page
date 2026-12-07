import type Anthropic from '@anthropic-ai/sdk'
import type { ChatEvent } from '@/lib/chat/protocol'

const MAX_ROUNDS = 4

/**
 * Qué hacer con cada llamada a herramienta: `events` va al cliente (acciones,
 * tarjetas); `result` vuelve al modelo. Sin ningún `result`, el turno termina.
 */
export type ToolHandler = (block: Anthropic.ToolUseBlock) => {
  events: ChatEvent[]
  result?: Anthropic.ToolResultBlockParam
}

type RunOptions = {
  client: Anthropic
  params: Omit<Anthropic.MessageCreateParamsNonStreaming, 'messages'>
  messages: Anthropic.MessageParam[]
  signal: AbortSignal
  emit: (event: ChatEvent) => void
  onToolUse: ToolHandler
}

/** Bucle de herramientas con streaming del texto, acotado a MAX_ROUNDS llamadas al modelo. */
export async function runConversation({ client, params, messages, signal, emit, onToolUse }: RunOptions) {
  let history = messages
  let wroteText = false

  for (let round = 0; round < MAX_ROUNDS; round++) {
    let separated = round === 0
    const stream = client.messages.stream({ ...params, messages: history }, { signal })
    for await (const event of stream) {
      if (event.type !== 'content_block_delta' || event.delta.type !== 'text_delta') continue
      if (!separated && wroteText) emit({ type: 'text', text: '\n\n' })
      separated = true
      wroteText = true
      emit({ type: 'text', text: event.delta.text })
    }

    const message = await stream.finalMessage()
    if (message.stop_reason === 'refusal') {
      emit({ type: 'error', code: 'failed' })
      return
    }
    if (message.stop_reason === 'max_tokens') return

    const results: Anthropic.ToolResultBlockParam[] = []
    for (const block of message.content) {
      if (block.type !== 'tool_use') continue
      const outcome = onToolUse(block)
      outcome.events.forEach(emit)
      if (outcome.result) results.push(outcome.result)
    }
    if (results.length === 0) return

    history = [...history, { role: 'assistant', content: message.content }, { role: 'user', content: results }]
  }
}
