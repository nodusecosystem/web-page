import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DemoExperience } from '@/components/demo/DemoExperience'
import { getBookingSlots } from '@/lib/booking-actions'
import chatEs from '@/lib/i18n/chat/es.json'
import esDict from '@/lib/i18n/es.json'

vi.mock('@/lib/booking-actions', () => ({ getBookingSlots: vi.fn(), bookCall: vi.fn() }))

const strings = esDict.demo
const [tienda] = strings.bots
const fetchMock = vi.fn<typeof fetch>()
const getBookingSlotsMock = vi.mocked(getBookingSlots)

function streamResponse(events: object[]): Response {
  const body = events.map((event) => `${JSON.stringify(event)}\n`).join('')
  return new Response(new TextEncoder().encode(body), { headers: { 'content-type': 'application/x-ndjson' } })
}

describe('DemoExperience', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('asks which bot to try before opening the chat', () => {
    render(<DemoExperience strings={strings} locale="es" privacyHref="/es/politica-de-privacidad" />)
    expect(screen.getByRole('heading', { name: strings.pickerHeading })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: new RegExp(strings.pick) })).toHaveLength(3)
    expect(screen.queryByRole('log')).not.toBeInTheDocument()
  })

  it('chats with the chosen bot, renders its cards and lets the visitor pick a slot', async () => {
    fetchMock
      .mockResolvedValueOnce(
        streamResponse([
          { type: 'text', text: 'Tenemos estos tenis:' },
          {
            type: 'card',
            card: { kind: 'products', items: [{ id: 'tenis-urbanos', emoji: '👟', name: 'Tenis urbanos blancos', detail: 'Tallas 35 a 43', price: 189_900 }] },
          },
          { type: 'card', card: { kind: 'slots', days: [{ label: 'lunes 14 de diciembre', slots: [{ start: '2026-12-14T14:00:00.000Z', time: '09:00' }] }] } },
        ]),
      )
      .mockResolvedValueOnce(streamResponse([{ type: 'text', text: '¡Listo!' }]))

    render(<DemoExperience strings={strings} locale="es" privacyHref="/es/politica-de-privacidad" />)
    fireEvent.click(screen.getByRole('button', { name: new RegExp(tienda.name) }))
    expect(screen.getByText(tienda.greeting)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: tienda.suggestions[0] }))
    expect(await screen.findByText('Tenis urbanos blancos')).toBeInTheDocument()
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({ bot: 'tienda', locale: 'es' })

    fireEvent.click(await screen.findByRole('button', { name: '09:00' }))
    expect(await screen.findByText('¡Listo!')).toBeInTheDocument()
    const second = JSON.parse(String(fetchMock.mock.calls[1][1]?.body)) as { messages: { content: string }[] }
    expect(second.messages[1].content).toMatch(/tenis-urbanos/)
    expect(second.messages.at(-1)?.content).toBe('Quiero el lunes 14 de diciembre a las 09:00')
  })

  it('ends by inviting the visitor to book a real call with NODUS', async () => {
    getBookingSlotsMock.mockResolvedValue({ ok: true, slots: ['2026-12-14T14:00:00.000Z'] })
    fetchMock.mockResolvedValueOnce(
      streamResponse([
        { type: 'card', card: { kind: 'lead', name: 'Ana Prueba', contact: '+57 300 1234567', stage: 'Listo para pagar', tags: ['Tienda online'], summary: 'Tenis para regalo' } },
        { type: 'action', action: 'booking' },
        { type: 'text', text: 'Así cerraría la venta tu bot. Agenda una llamada con NODUS:' },
      ]),
    )
    render(<DemoExperience strings={strings} locale="es" privacyHref="/es/politica-de-privacidad" />)
    fireEvent.click(screen.getByRole('button', { name: new RegExp(tienda.name) }))
    fireEvent.click(screen.getByRole('button', { name: tienda.suggestions[0] }))

    expect(await screen.findByText(strings.cards.lead)).toBeInTheDocument()
    expect(await screen.findByRole('region', { name: chatEs.booking.title })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: '09:00' })).toBeInTheDocument()
  })

  it('goes back to the bot picker', () => {
    render(<DemoExperience strings={strings} locale="es" privacyHref="/es/politica-de-privacidad" />)
    fireEvent.click(screen.getByRole('button', { name: new RegExp(tienda.name) }))
    fireEvent.click(screen.getByRole('button', { name: strings.chat.change }))
    expect(screen.getByRole('heading', { name: strings.pickerHeading })).toBeInTheDocument()
  })
})
