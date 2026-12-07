'use client'

import { CalendarDays } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState, type SubmitEvent } from 'react'
import type { BookingStrings } from '@/components/chat/types'
import { trackLead } from '@/lib/analytics'
import { bookCall, getBookingSlots } from '@/lib/booking-actions'
import { BOOKING_TIME_ZONE, groupByDay, timeOf } from '@/lib/booking-slots'
import { cn } from '@/lib/cn'
import { EMAIL_REGEX, MIN_NAME_LENGTH } from '@/lib/constants/contact'
import { format } from '@/lib/format'

const RANGE_DAYS = 14
const MAX_DAYS = 4
const DAY_MS = 86_400_000

type SlotsState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; slots: string[] }
type Outcome = 'idle' | 'submitting' | 'booked' | 'taken' | 'failed'
type FieldErrors = Partial<Record<'name' | 'email' | 'consent', string>>

type ChatBookingProps = {
  strings: BookingStrings
  locale: string
  privacyHref: string
  /** Contexto de la conversación para el equipo (va en la reserva del CRM). */
  context: string
  /** Origen del agendamiento en la analítica. */
  placement?: string
}

const dayLabel = (locale: string, instant: string) =>
  new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: BOOKING_TIME_ZONE,
  }).format(new Date(instant))

function validate(strings: BookingStrings, name: string, email: string, consent: boolean): FieldErrors {
  const errors: FieldErrors = {}
  if (name.trim().length < MIN_NAME_LENGTH) errors.name = format(strings.nameTooShort, { min: MIN_NAME_LENGTH })
  if (!EMAIL_REGEX.test(email.trim())) errors.email = strings.emailInvalid
  if (!consent) errors.consent = strings.consentRequired
  return errors
}

async function fetchSlots(): Promise<SlotsState> {
  const now = Date.now()
  const result = await getBookingSlots(
    new Date(now).toISOString(),
    new Date(now + RANGE_DAYS * DAY_MS).toISOString(),
  ).catch(() => ({ ok: false as const }))
  return result.ok ? { status: 'ready', slots: result.slots } : { status: 'error' }
}

function useSlots() {
  const [state, setState] = useState<SlotsState>({ status: 'loading' })
  useEffect(() => {
    let active = true
    void fetchSlots().then((next) => active && setState(next))
    return () => {
      active = false
    }
  }, [])
  const reload = () => {
    setState({ status: 'loading' })
    void fetchSlots().then(setState)
  }
  return { state, reload }
}

function SlotPicker({
  slots,
  locale,
  selected,
  onSelect,
}: Readonly<{ slots: string[]; locale: string; selected: string | null; onSelect: (slot: string) => void }>) {
  const days = Object.values(groupByDay(slots)).slice(0, MAX_DAYS)
  return (
    <div className="flex flex-col gap-3">
      {days.map((daySlots) => (
        <div key={daySlots[0]} role="group" aria-label={dayLabel(locale, daySlots[0])}>
          <p className="text-xs font-semibold text-dark/70 first-letter:uppercase">{dayLabel(locale, daySlots[0])}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {daySlots.map((slot) => (
              <button
                key={slot}
                type="button"
                aria-pressed={selected === slot}
                onClick={() => onSelect(slot)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-teal-light',
                  selected === slot
                    ? 'border-dark bg-dark text-white'
                    : 'border-dark/15 bg-white text-dark hover:border-teal-light',
                )}
              >
                {timeOf(slot)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function Field({
  id,
  label,
  error,
  ...rest
}: Readonly<{ id: string; label: string; error?: string } & React.ComponentPropsWithoutRef<'input'>>) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-semibold text-dark">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(
          'h-9 rounded-lg border bg-white px-3 text-sm text-dark focus:ring-2 focus:outline-none',
          error ? 'border-red-500 focus:ring-red-200' : 'border-dark/15 focus:border-teal-light focus:ring-teal-light/20',
        )}
        {...rest}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** Agendador compacto dentro del chat: franjas libres del CRM + nombre, correo y consentimiento. */
export function ChatBooking({ strings, locale, privacyHref, context, placement = 'ai_chat' }: Readonly<ChatBookingProps>) {
  const { state, reload } = useSlots()
  const [selected, setSelected] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [consent, setConsent] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [outcome, setOutcome] = useState<Outcome>('idle')

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = validate(strings, name, email, consent)
    setErrors(found)
    if (!selected || Object.keys(found).length > 0) return
    setOutcome('submitting')
    const result = await bookCall({
      start: selected,
      name,
      email,
      website: '',
      challenge: 'Chat de IA',
      message: context,
      locale,
    }).catch(() => ({ status: 'failed' as const }))
    setOutcome(result.status)
    if (result.status === 'booked') trackLead('call', { placement })
    if (result.status === 'taken') {
      setSelected(null)
      reload()
    }
  }

  if (outcome === 'booked' && selected) {
    return (
      <p role="status" className="rounded-2xl bg-teal-light/20 p-4 text-sm leading-relaxed text-dark">
        {format(strings.booked, { day: dayLabel(locale, selected), time: timeOf(selected), email: email.trim() })}
      </p>
    )
  }

  return (
    <section aria-label={strings.title} className="flex flex-col gap-3 rounded-2xl border border-dark/10 bg-white p-4">
      <div className="flex items-start gap-2">
        <CalendarDays aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-dark" />
        <div>
          <p className="text-sm font-bold text-dark">{strings.title}</p>
          <p className="text-xs text-dark/70">
            {strings.detail} · {strings.timeZone}
          </p>
        </div>
      </div>

      {state.status === 'loading' ? <p className="text-xs text-dark/70">{strings.loading}</p> : null}
      {state.status === 'error' ? <p className="text-xs text-dark/70">{strings.error}</p> : null}
      {state.status === 'ready' && state.slots.length === 0 ? (
        <p className="text-xs text-dark/70">{strings.empty}</p>
      ) : null}
      {outcome === 'taken' ? <p role="alert" className="text-xs text-red-600">{strings.taken}</p> : null}
      {outcome === 'failed' ? <p role="alert" className="text-xs text-red-600">{strings.failed}</p> : null}

      {state.status === 'ready' && state.slots.length > 0 && !selected ? (
        <SlotPicker slots={state.slots} locale={locale} selected={selected} onSelect={setSelected} />
      ) : null}

      {selected ? (
        <form noValidate onSubmit={submit} className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 rounded-lg bg-teal-light/15 px-3 py-2 text-xs font-semibold text-dark">
            <span className="first-letter:uppercase">
              {dayLabel(locale, selected)} · {timeOf(selected)}
            </span>
            <button type="button" onClick={() => setSelected(null)} className="underline hover:text-dark/70">
              {strings.change}
            </button>
          </div>
          <Field
            id="chat-booking-name"
            label={strings.nameLabel}
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={errors.name}
          />
          <Field
            id="chat-booking-email"
            label={strings.emailLabel}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
          />
          <div className="flex items-start gap-2">
            <input
              id="chat-booking-consent"
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              aria-invalid={errors.consent ? true : undefined}
              aria-describedby={errors.consent ? 'chat-booking-consent-error' : undefined}
              className="mt-0.5 h-4 w-4 accent-teal-light"
            />
            <label htmlFor="chat-booking-consent" className="text-xs leading-relaxed text-dark/70">
              {strings.consentLabel}{' '}
              <Link href={privacyHref} className="font-semibold text-dark underline">
                {strings.consentLink}
              </Link>
            </label>
          </div>
          {errors.consent ? (
            <p id="chat-booking-consent-error" role="alert" className="text-xs text-red-600">
              {errors.consent}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={outcome === 'submitting'}
            className="h-10 rounded-full bg-teal-light text-sm font-semibold text-dark transition-colors hover:bg-dark hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-light disabled:opacity-60"
          >
            {outcome === 'submitting' ? strings.submitting : strings.confirm}
          </button>
        </form>
      ) : null}
    </section>
  )
}
