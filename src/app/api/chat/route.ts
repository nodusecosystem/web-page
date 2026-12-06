import Anthropic from '@anthropic-ai/sdk'
import { CHAT_TOOLS, TOOL_ANDREA, TOOL_BOOKING, buildSystem } from '@/lib/chat/prompt'
import {
  MAX_SUMMARY_CHARS,
  parseChatRequest,
  type ChatErrorCode,
  type ChatEvent,
} from '@/lib/chat/protocol'
import { allowRequest, clientIp } from '@/lib/chat/rate-limit'

const MODEL = 'claude-haiku-5-5'
const MAX_TOKENS = 2048

let client: Anthropic | null = null
const getClient = (): Anthropic | null => {
  if (!process.env.ANTHROPIC_API_KEY) return null
  client ??= new Anthropic()
  return client
}

const encoder = new TextEncoder()
const line = (event: ChatEvent) => encoder.encode(`${JSON.stringify(event)}\n`)

const STATUS: Record<ChatErrorCode, number> = { rate_limited: 429, limit: 429, failed: 400 }
const errorResponse = (code: ChatErrorCode, status = STATUS[code]) =>
  Response.json({ type: 'error', code }, { status })

/** Solo peticiones del propio sitio: el Origin debe coincidir con el Host. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return false
  try {
    return new URL(origin).host === request.headers.get('host')
  } catch {
    return false
  }
}

function toolEvent(block: Anthropic.ToolUseBlock): ChatEvent | null {
  if (block.name === TOOL_BOOKING) return { type: 'action', action: 'booking' }
  if (block.name !== TOOL_ANDREA) return null
  const input: unknown = block.input
  const summary =
    typeof input === 'object' && input !== null && 'resumen' in input && typeof input.resumen === 'string'
      ? input.resumen.trim().slice(0, MAX_SUMMARY_CHARS)
      : undefined
  return { type: 'action', action: 'andrea', summary: summary || undefined }
}

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return errorResponse('failed', 403)
  if (!allowRequest(clientIp(request.headers))) return errorResponse('rate_limited')

  const parsed = parseChatRequest(await request.json().catch(() => null))
  if (typeof parsed === 'string') return errorResponse(parsed)

  const anthropic = getClient()
  if (!anthropic) return errorResponse('failed', 503)

  const stream = anthropic.messages.stream(
    {
      model: MODEL,
      max_tokens: MAX_TOKENS,
      output_config: { effort: 'low' },
      system: buildSystem(parsed.locale === 'en' ? 'en' : 'es'),
      tools: CHAT_TOOLS,
      messages: parsed.messages,
    },
    { signal: request.signal },
  )

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            controller.enqueue(line({ type: 'text', text: event.delta.text }))
          }
        }
        const message = await stream.finalMessage()
        if (message.stop_reason === 'refusal') {
          controller.enqueue(line({ type: 'error', code: 'failed' }))
        } else if (message.stop_reason !== 'max_tokens') {
          for (const block of message.content) {
            const action = block.type === 'tool_use' ? toolEvent(block) : null
            if (action) controller.enqueue(line(action))
          }
        }
      } catch (error) {
        if (!request.signal.aborted) {
          console.error('[chat]', error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error)
          controller.enqueue(line({ type: 'error', code: 'failed' }))
        }
      } finally {
        controller.close()
      }
    },
    cancel() {
      stream.abort()
    },
  })

  return new Response(body, {
    headers: {
      'content-type': 'application/x-ndjson; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}
