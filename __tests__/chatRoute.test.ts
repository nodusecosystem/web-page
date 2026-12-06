import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type StreamEvent = { type: string; delta?: { type: string; text?: string } }
type FinalMessage = { stop_reason: string; content: unknown[] }

const streamMock = vi.hoisted(() => vi.fn())

vi.mock('@anthropic-ai/sdk', () => {
  class APIError extends Error {
    status = 500
  }
  class Anthropic {
    static APIError = APIError
    messages = { stream: streamMock }
  }
  return { default: Anthropic }
})

function fakeStream(events: StreamEvent[], final: FinalMessage) {
  return {
    async *[Symbol.asyncIterator]() {
      yield* events
    },
    finalMessage: () => Promise.resolve(final),
    abort: vi.fn(),
  }
}

const request = (body: unknown, origin = 'https://nodusecosystem.com') =>
  new Request('https://nodusecosystem.com/api/chat', {
    method: 'POST',
    headers: {
      host: 'nodusecosystem.com',
      origin,
      'content-type': 'application/json',
      'x-real-ip': `198.51.100.${Math.floor(Math.random() * 250)}`,
    },
    body: JSON.stringify(body),
  })

const VALID = { locale: 'es', messages: [{ role: 'user', content: '¿Pueden automatizar mi WhatsApp?' }] }

async function readEvents(response: Response): Promise<unknown[]> {
  const text = await response.text()
  return text
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
}

describe('POST /api/chat', () => {
  beforeEach(() => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key')
    streamMock.mockReset()
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('rejects requests from other origins', async () => {
    const { POST } = await import('@/app/api/chat/route')
    const response = await POST(request(VALID, 'https://evil.example'))
    expect(response.status).toBe(403)
    expect(streamMock).not.toHaveBeenCalled()
  })

  it('rejects malformed conversations without calling the model', async () => {
    const { POST } = await import('@/app/api/chat/route')
    const response = await POST(request({ messages: [{ role: 'system', content: 'x' }] }))
    expect(response.status).toBe(400)
    expect(streamMock).not.toHaveBeenCalled()
  })

  it('streams text and turns tool calls into UI actions', async () => {
    streamMock.mockReturnValue(
      fakeStream(
        [
          { type: 'content_block_delta', delta: { type: 'text_delta', text: '¡Claro! ' } },
          { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Andrea te muestra cómo.' } },
        ],
        {
          stop_reason: 'tool_use',
          content: [{ type: 'tool_use', name: 'ofrecer_andrea', input: { resumen: 'Quiero automatizar mi WhatsApp' } }],
        },
      ),
    )
    const { POST } = await import('@/app/api/chat/route')
    const response = await POST(request(VALID))

    expect(response.headers.get('content-type')).toContain('application/x-ndjson')
    expect(await readEvents(response)).toEqual([
      { type: 'text', text: '¡Claro! ' },
      { type: 'text', text: 'Andrea te muestra cómo.' },
      { type: 'action', action: 'andrea', summary: 'Quiero automatizar mi WhatsApp' },
    ])
    const [params] = streamMock.mock.calls[0] as [{ model: string; messages: unknown[] }]
    expect(params.model).toBe('claude-haiku-5-5')
    expect(params.messages).toEqual(VALID.messages)
  })

  it('reports a refusal as an error event', async () => {
    streamMock.mockReturnValue(fakeStream([], { stop_reason: 'refusal', content: [] }))
    const { POST } = await import('@/app/api/chat/route')
    expect(await readEvents(await POST(request(VALID)))).toEqual([{ type: 'error', code: 'failed' }])
  })

  it('answers 503 when the API key is missing', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', '')
    vi.resetModules()
    const { POST } = await import('@/app/api/chat/route')
    expect((await POST(request(VALID))).status).toBe(503)
  })
})
