import Anthropic from '@anthropic-ai/sdk'
import type { DemoId, DemoLocale } from '@/lib/chat/demos/data'
import { buildDemoSystem } from '@/lib/chat/demos/prompts'
import { DEMO_TOOLS, runDemoTool } from '@/lib/chat/demos/tools'
import { CHAT_TOOLS, TOOL_ANDREA, TOOL_BOOKING, TOOL_DEMO, buildSystem } from '@/lib/chat/prompt'
import {
  MAX_SUMMARY_CHARS,
  parseChatRequest,
  type ChatErrorCode,
  type ChatEvent,
} from '@/lib/chat/protocol'
import { allowRequest, clientIp } from '@/lib/chat/rate-limit'
import { runConversation, type ToolHandler } from '@/lib/chat/run-conversation'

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

function assistantAction(block: Anthropic.ToolUseBlock): ChatEvent | null {
  if (block.name === TOOL_BOOKING) return { type: 'action', action: 'booking' }
  if (block.name === TOOL_DEMO) return { type: 'action', action: 'demo' }
  if (block.name !== TOOL_ANDREA) return null
  const input: unknown = block.input
  const summary =
    typeof input === 'object' && input !== null && 'resumen' in input && typeof input.resumen === 'string'
      ? input.resumen.trim().slice(0, MAX_SUMMARY_CHARS)
      : undefined
  return { type: 'action', action: 'andrea', summary: summary || undefined }
}

/** Asistente de la web: sus herramientas son acciones de UI y terminan el turno. */
const assistantTools: ToolHandler = (block) => {
  const action = assistantAction(block)
  return { events: action ? [action] : [] }
}

/**
 * Demos: las herramientas se ejecutan con datos ficticios y el modelo sigue con su resultado.
 * El cierre no vende: abre el agendador real de NODUS.
 */
const demoTools =
  (demo: DemoId, locale: DemoLocale): ToolHandler =>
  (block) => {
    const outcome = runDemoTool(demo, block.name, block.input, locale)
    const cards: ChatEvent[] = outcome.cards.map((card) => ({ type: 'card', card }))
    return {
      events: outcome.closing ? [...cards, { type: 'action', action: 'booking' }] : cards,
      result: { type: 'tool_result', tool_use_id: block.id, content: outcome.content, is_error: outcome.isError },
    }
  }

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return errorResponse('failed', 403)
  if (!allowRequest(clientIp(request.headers))) return errorResponse('rate_limited')

  const parsed = parseChatRequest(await request.json().catch(() => null))
  if (typeof parsed === 'string') return errorResponse(parsed)

  const anthropic = getClient()
  if (!anthropic) return errorResponse('failed', 503)

  const locale: DemoLocale = parsed.locale === 'en' ? 'en' : 'es'
  const { bot } = parsed
  const abort = new AbortController()
  request.signal.addEventListener('abort', () => abort.abort())

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        await runConversation({
          client: anthropic,
          params: {
            model: MODEL,
            max_tokens: MAX_TOKENS,
            output_config: { effort: 'low' },
            system: bot ? buildDemoSystem(bot, locale) : buildSystem(locale),
            tools: bot ? DEMO_TOOLS[bot] : CHAT_TOOLS,
          },
          messages: parsed.messages,
          signal: abort.signal,
          emit: (event) => controller.enqueue(line(event)),
          onToolUse: bot ? demoTools(bot, locale) : assistantTools,
        })
      } catch (error) {
        if (!abort.signal.aborted) {
          console.error('[chat]', error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error)
          controller.enqueue(line({ type: 'error', code: 'failed' }))
        }
      } finally {
        controller.close()
      }
    },
    cancel() {
      abort.abort()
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
