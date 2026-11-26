import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BookingCalendar } from '@/components/ui/BookingCalendar'
import { bookCall, getBookingSlots } from '@/lib/booking-actions'
import { useBookingStore } from '@/lib/booking-store'
import { buildWhatsAppLink } from '@/lib/constants/site'
import { sendContactEmail } from '@/lib/emailjs'
import { ContactForm } from '@/views/ContactForm'
import esDict from '@/lib/i18n/es.json'

// Agendador conectado al CRM: solo se eligen franjas libres, la reserva se
// crea en el CRM antes del correo y una franja ocupada pide elegir otra.

vi.mock('@/lib/emailjs', () => ({ sendContactEmail: vi.fn() }))
vi.mock('@/lib/booking-actions', () => ({ getBookingSlots: vi.fn(), bookCall: vi.fn() }))

const FORM_STRINGS = esDict.contact.form
const SCHEDULER = esDict.contact.scheduler
const sendContactEmailMock = vi.mocked(sendContactEmail)
const getBookingSlotsMock = vi.mocked(getBookingSlots)
const bookCallMock = vi.mocked(bookCall)

// Jueves 17-sep-2026, 12:00 en Colombia.
const TODAY_ISO = '2026-09-17T17:00:00.000Z'
const SLOTS = [
  '2026-09-21T14:00:00.000Z', // lunes 21, 09:00
  '2026-09-21T16:00:00.000Z', // lunes 21, 11:00
  '2026-09-22T19:00:00.000Z', // martes 22, 14:00
]

function renderBookingExperience() {
  return render(
    <>
      <BookingCalendar strings={SCHEDULER} locale="es" today={TODAY_ISO} />
      <ContactForm
        strings={FORM_STRINGS}
        responseTime={esDict.site.responseTime}
        whatsappHref={buildWhatsAppLink(esDict.site.whatsappMessage)}
        locale="es"
      />
    </>,
  )
}

async function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText(FORM_STRINGS.fields.name.label), {
    target: { value: 'Ana Pérez' },
  })
  fireEvent.change(screen.getByLabelText(FORM_STRINGS.fields.email.label), {
    target: { value: 'ana@example.com' },
  })
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByRole('button', { name: FORM_STRINGS.submit }))
}

describe('booking flow', () => {
  beforeEach(() => {
    useBookingStore.setState({ booking: null })
    sendContactEmailMock.mockReset().mockResolvedValue(undefined)
    getBookingSlotsMock.mockReset().mockResolvedValue({ ok: true, slots: SLOTS })
    bookCallMock.mockReset().mockResolvedValue({ status: 'booked' })
    // Solo se congela la fecha: las promesas y los timers siguen reales.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(TODAY_ISO))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('moves to the real current month when the prerendered date is old', async () => {
    render(<BookingCalendar strings={SCHEDULER} locale="es" today="2026-07-01T17:00:00.000Z" />)

    expect(await screen.findByText('septiembre de 2026')).toBeInTheDocument()
    await waitFor(() =>
      expect(getBookingSlotsMock).toHaveBeenLastCalledWith(
        '2026-09-01T05:00:00.000Z',
        '2026-10-01T05:00:00.000Z',
      ),
    )
  })

  it('asks the CRM for the month in Colombia time and enables only free days', async () => {
    renderBookingExperience()

    expect(screen.getByText(SCHEDULER.loadingSlots)).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: '21' })).toBeEnabled())
    expect(getBookingSlotsMock).toHaveBeenCalledWith(
      '2026-09-01T05:00:00.000Z',
      '2026-10-01T05:00:00.000Z',
    )
    expect(screen.getByRole('button', { name: '17' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '23' })).toBeDisabled()
    // Primer día libre y su primera hora, preseleccionados.
    expect(screen.getByRole('button', { name: '21' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '09:00' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '11:00' })).toBeInTheDocument()
  })

  it('shows the hours of the chosen day', async () => {
    renderBookingExperience()
    await waitFor(() => expect(screen.getByRole('button', { name: '22' })).toBeEnabled())

    fireEvent.click(screen.getByRole('button', { name: '22' }))

    expect(screen.getByRole('button', { name: '14:00' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: '09:00' })).not.toBeInTheDocument()
  })

  it('limits navigation to the current month and the next two', async () => {
    renderBookingExperience()
    await screen.findByRole('button', { name: '09:00' })

    expect(screen.getByRole('button', { name: SCHEDULER.previousMonthLabel })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: SCHEDULER.nextMonthLabel }))
    expect(screen.getByText('octubre de 2026')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: SCHEDULER.nextMonthLabel }))
    expect(screen.getByRole('button', { name: SCHEDULER.nextMonthLabel })).toBeDisabled()
    await waitFor(() => expect(getBookingSlotsMock).toHaveBeenCalledTimes(3))
  })

  it('warns when the CRM cannot be reached', async () => {
    getBookingSlotsMock.mockResolvedValue({ ok: false })
    renderBookingExperience()

    expect(await screen.findByText(SCHEDULER.slotsError)).toBeInTheDocument()
  })

  it('books the call in the CRM, then sends the email', async () => {
    renderBookingExperience()
    fireEvent.click(await screen.findByRole('button', { name: '11:00' }))
    fireEvent.click(screen.getByRole('button', { name: SCHEDULER.confirm }))

    expect(
      screen.getByText(`21 de septiembre ${FORM_STRINGS.bookingConnector} 11:00`),
    ).toBeInTheDocument()

    await fillAndSubmit()

    expect(await screen.findByText(FORM_STRINGS.bookedDescription)).toBeInTheDocument()
    expect(bookCallMock).toHaveBeenCalledWith(
      expect.objectContaining({
        start: '2026-09-21T16:00:00.000Z',
        name: 'Ana Pérez',
        email: 'ana@example.com',
        locale: 'es',
      }),
    )
    expect(sendContactEmailMock).toHaveBeenCalledWith(
      expect.objectContaining({ bookingDay: '21 de septiembre', bookingTime: '11:00' }),
    )
  })

  it('asks for another time when the slot was taken, without sending the email', async () => {
    bookCallMock.mockResolvedValue({ status: 'taken' })
    renderBookingExperience()
    await screen.findByRole('button', { name: '09:00' })
    fireEvent.click(screen.getByRole('button', { name: SCHEDULER.confirm }))

    await fillAndSubmit()

    expect(await screen.findByText(FORM_STRINGS.slotTaken)).toBeInTheDocument()
    expect(sendContactEmailMock).not.toHaveBeenCalled()
    expect(useBookingStore.getState().booking).toBeNull()
  })

  it('falls back to the email when the CRM does not book it', async () => {
    bookCallMock.mockResolvedValue({ status: 'failed' })
    renderBookingExperience()
    await screen.findByRole('button', { name: '09:00' })
    fireEvent.click(screen.getByRole('button', { name: SCHEDULER.confirm }))

    await fillAndSubmit()

    expect(await screen.findByText(FORM_STRINGS.successDescription)).toBeInTheDocument()
    expect(sendContactEmailMock).toHaveBeenCalledTimes(1)
  })
})
