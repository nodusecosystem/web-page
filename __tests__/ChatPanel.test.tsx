import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatPanel } from '@/components/chat/ChatPanel'
import { bookCall, getBookingSlots } from '@/lib/booking-actions'
import { WHATSAPP_NUMBER } from '@/lib/constants/site'
import strings from '@/lib/i18n/chat/es.json'

vi.mock('@/lib/booking-actions', () => ({ getBookingSlots: vi.fn(), bookCall: vi.fn() }))

const getBookingSlotsMock = vi.mocked(getBookingSlots)
const bookCallMock = vi.mocked(bookCall)
const fetchMock = vi.fn<typeof fetch>()

function streamResponse(events: object[]): Response {
  const body = events.map((event) => `${JSON.stringify(event)}\n`).join('')
  return new Response(new TextEncoder().encode(body), { headers: { 'content-type': 'application/x-ndjson' } })
}

function renderPanel() {
  return render(
    <ChatPanel open onClose={vi.fn()} closeLabel="Cerrar el chat" locale="es" privacyHref="/es/politica-de-privacidad" />,
  )
}

function ask(text: string) {
  fireEvent.change(screen.getByLabelText(strings.inputLabel), { target: { value: text } })
  fireEvent.click(screen.getByRole('button', { name: strings.send }))
}

describe('ChatPanel', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    getBookingSlotsMock.mockReset()
    bookCallMock.mockReset()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('greets and offers suggested questions', () => {
    renderPanel()
    expect(screen.getByRole('dialog', { name: strings.title })).toBeInTheDocument()
    expect(screen.getByText(strings.greeting)).toBeInTheDocument()
    for (const suggestion of strings.suggestions) {
      expect(screen.getByRole('button', { name: suggestion })).toBeInTheDocument()
    }
  })

  it('streams the answer and sends the conversation to the API', async () => {
    fetchMock.mockResolvedValue(
      streamResponse([
        { type: 'text', text: 'Ofrecemos pauta, ' },
        { type: 'text', text: 'web y automatización.' },
      ]),
    )
    renderPanel()
    fireEvent.click(screen.getByRole('button', { name: strings.suggestions[0] }))

    expect(await screen.findByText('Ofrecemos pauta, web y automatización.')).toBeInTheDocument()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/chat')
    expect(JSON.parse(String(init?.body))).toEqual({
      locale: 'es',
      messages: [{ role: 'user', content: strings.suggestions[0] }],
    })
  })

  it('hands off to Andrea on WhatsApp with a summary of what the visitor needs', async () => {
    fetchMock.mockResolvedValue(
      streamResponse([
        { type: 'text', text: 'Andrea te lo muestra en vivo.' },
        { type: 'action', action: 'andrea', summary: 'Quiero automatizar mi WhatsApp' },
      ]),
    )
    renderPanel()
    ask('¿Pueden automatizar mi WhatsApp?')

    const link = await screen.findByRole('link', { name: strings.andrea.button })
    const href = link.getAttribute('href') ?? ''
    expect(href).toContain(`wa.me/${WHATSAPP_NUMBER}`)
    expect(decodeURIComponent(href)).toContain('Quiero automatizar mi WhatsApp')
  })

  it('links to the bot demo page when the assistant offers it', async () => {
    fetchMock.mockResolvedValue(streamResponse([{ type: 'action', action: 'demo' }]))
    renderPanel()
    ask('¿Puedo probar un bot?')
    expect(await screen.findByRole('link', { name: strings.demo.button })).toHaveAttribute('href', '/es/demo')
  })

  it('books the discovery call inside the chat', async () => {
    getBookingSlotsMock.mockResolvedValue({ ok: true, slots: ['2026-12-10T14:00:00.000Z'] })
    bookCallMock.mockResolvedValue({ status: 'booked' })
    fetchMock.mockResolvedValue(
      streamResponse([
        { type: 'text', text: 'Elige un horario:' },
        { type: 'action', action: 'booking' },
      ]),
    )
    renderPanel()
    ask('Quiero agendar una llamada')

    fireEvent.click(await screen.findByRole('button', { name: '09:00' }))
    fireEvent.change(screen.getByLabelText(strings.booking.nameLabel), { target: { value: 'Ana Pérez' } })
    fireEvent.change(screen.getByLabelText(strings.booking.emailLabel), { target: { value: 'ana@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: strings.booking.confirm }))
    expect(await screen.findByText(strings.booking.consentRequired)).toBeInTheDocument()
    expect(bookCallMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: strings.booking.confirm }))

    await waitFor(() => expect(bookCallMock).toHaveBeenCalledTimes(1))
    expect(bookCallMock.mock.calls[0][0]).toMatchObject({
      start: '2026-12-10T14:00:00.000Z',
      name: 'Ana Pérez',
      email: 'ana@example.com',
      locale: 'es',
    })
    expect(await screen.findByRole('status')).toHaveTextContent('ana@example.com')
  })

  it('points to Andrea when the message limit is reached', async () => {
    fetchMock.mockResolvedValue(Response.json({ type: 'error', code: 'limit' }, { status: 429 }))
    renderPanel()
    ask('Hola')

    expect(await screen.findByText(strings.limitReached)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: strings.andrea.button })).toBeInTheDocument()
    expect(screen.getByLabelText(strings.inputLabel)).toBeDisabled()
  })
})
