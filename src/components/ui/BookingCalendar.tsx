'use client'

import { CalendarDays, ChevronLeft, ChevronRight, Loader2, Video } from 'lucide-react'
import { useEffect, useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { trackLead } from '@/lib/analytics'
import { getBookingSlots } from '@/lib/booking-actions'
import {
  BOOKING_TIME_ZONE,
  dayKey,
  fallbackSlots,
  groupByDay,
  monthRange,
  timeOf,
  todayInColombia,
} from '@/lib/booking-slots'
import { useBookingStore } from '@/lib/booking-store'
import { cn } from '@/lib/cn'

// Agendador: pide al CRM (vía Server Action) las franjas libres del mes y solo
// deja elegir esas. Si el CRM no responde, ofrece los días hábiles de 09:00 a
// 17:00 y avisa de que la hora se confirmará por correo.

/** Meses navegables hacia delante (el CRM acepta reservas hasta 60 días). */
const MONTHS_AHEAD = 2

type MonthSlots = { fallback: boolean; byDay: Record<string, string[]> }

type BookingCalendarStrings = {
  weekdays: string[]
  previousMonthLabel: string
  nextMonthLabel: string
  timeZoneLabel: string
  availableTitle: string
  timeLabel: string
  loadingSlots: string
  noSlotsMonth: string
  slotsError: string
  callTitle: string
  callDetail: string
  confirm: string
}

type BookingCalendarProps = {
  strings: BookingCalendarStrings
  locale: string
  today: string
}

const monthIndex = (year: number, month: number) => year * 12 + month

export function BookingCalendar({ strings, locale, today }: Readonly<BookingCalendarProps>) {
  const setBooking = useBookingStore((state) => state.setBooking)
  // `today` llega del servidor (la página se prerenderiza en el build): al
  // montar se corrige con la fecha real del navegador.
  const [initial, setInitial] = useState(() => todayInColombia(new Date(today)))
  const [view, setView] = useState({ year: initial.year, month: initial.month })
  const [months, setMonths] = useState<Record<string, MonthSlots>>({})
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [selectedStart, setSelectedStart] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  useEffect(() => {
    const now = todayInColombia(new Date())
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInitial((previous) =>
      previous.year === now.year && previous.month === now.month ? previous : now,
    )
    setView((previous) =>
      monthIndex(previous.year, previous.month) < monthIndex(now.year, now.month)
        ? { year: now.year, month: now.month }
        : previous,
    )
  }, [])

  const monthId = `${view.year}-${view.month}`
  const current = months[monthId]

  useEffect(() => {
    if (current) return
    let active = true
    const { year, month } = view
    const { from, to } = monthRange(year, month)
    startTransition(async () => {
      const result = await getBookingSlots(from, to)
      if (!active) return
      const slots = result.ok ? result.slots : fallbackSlots(year, month, new Date())
      setMonths((previous) => ({
        ...previous,
        [`${year}-${month}`]: { fallback: !result.ok, byDay: groupByDay(slots) },
      }))
    })
    return () => {
      active = false
    }
  }, [current, view])

  const byDay = current?.byDay ?? {}
  const availableKeys = Object.keys(byDay).sort()
  const activeKey = selectedKey && byDay[selectedKey] ? selectedKey : (availableKeys[0] ?? null)
  const daySlots = activeKey ? byDay[activeKey] : []
  const activeStart =
    selectedStart && daySlots.includes(selectedStart) ? selectedStart : (daySlots[0] ?? null)

  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(Date.UTC(view.year, view.month, 1))
  const dayLabel = (instant: string) =>
    new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      timeZone: BOOKING_TIME_ZONE,
    }).format(new Date(instant))

  const daysInMonth = new Date(Date.UTC(view.year, view.month + 1, 0)).getUTCDate()
  const firstWeekday = (new Date(Date.UTC(view.year, view.month, 1)).getUTCDay() + 6) % 7
  const offset = monthIndex(view.year, view.month) - monthIndex(initial.year, initial.month)

  const changeMonth = (step: number) => {
    const target = new Date(Date.UTC(view.year, view.month + step, 1))
    setView({ year: target.getUTCFullYear(), month: target.getUTCMonth() })
    setSelectedKey(null)
    setSelectedStart(null)
  }

  const handleConfirm = () => {
    if (!activeStart) return
    setBooking({ start: activeStart, label: dayLabel(activeStart), time: timeOf(activeStart) })
    trackLead('call')
    document.getElementById('contacto')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  }

  const navButton =
    'inline-flex h-9 w-9 items-center justify-center rounded-full border border-dark/10 text-dark/40 transition-colors hover:border-teal-light hover:text-teal-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-light disabled:cursor-default disabled:opacity-40 disabled:hover:border-dark/10 disabled:hover:text-dark/40'

  return (
    <div className="mx-auto mt-12 max-w-4xl overflow-hidden rounded-3xl border border-dark/10 bg-white shadow-lg">
      <div className="grid lg:grid-cols-[1.2fr_1fr]">
        <div className="border-b border-dark/10 p-6 sm:p-8 lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 font-display text-lg font-bold">
              <CalendarDays aria-hidden className="h-5 w-5 text-teal-light" />
              {monthLabel}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label={strings.previousMonthLabel}
                disabled={offset <= 0}
                onClick={() => changeMonth(-1)}
                className={navButton}
              >
                <ChevronLeft aria-hidden className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={strings.nextMonthLabel}
                disabled={offset >= MONTHS_AHEAD}
                onClick={() => changeMonth(1)}
                className={navButton}
              >
                <ChevronRight aria-hidden className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-7 gap-2" aria-busy={!current}>
            {strings.weekdays.map((weekday, index) => (
              <span key={`${weekday}-${index}`} className="text-center text-xs font-semibold text-dark/60">
                {weekday}
              </span>
            ))}
            {Array.from({ length: firstWeekday }, (_, index) => (
              <span key={`blank-${index}`} aria-hidden className="h-10" />
            ))}
            {Array.from({ length: daysInMonth }, (_, index) => {
              const day = index + 1
              const key = dayKey(view.year, view.month, day)
              const disabled = !byDay[key]
              const selected = key === activeKey
              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  onClick={() => {
                    setSelectedKey(key)
                    setSelectedStart(null)
                  }}
                  className={cn(
                    'flex h-10 items-center justify-center rounded-lg text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-light',
                    selected && 'bg-teal-light font-bold text-dark',
                    disabled && 'text-dark/20 line-through',
                    !disabled && !selected && 'text-dark/70 hover:bg-teal-light/10',
                  )}
                >
                  {day}
                </button>
              )
            })}
          </div>
          <p className="mt-4 text-xs text-dark/60">{strings.timeZoneLabel}</p>
        </div>

        <div className="flex flex-col gap-6 p-6 sm:p-8">
          <div>
            <p className="text-sm font-semibold text-dark/70">{strings.availableTitle}</p>
            <p className="font-sans mt-1 text-lg font-bold">
              {activeStart ? dayLabel(activeStart) : '—'}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <p id="booking-time-label" className="text-sm font-semibold text-dark">
              {strings.timeLabel}
            </p>
            {current ? null : (
              <p className="flex items-center gap-2 text-sm text-dark/60" role="status">
                <Loader2 aria-hidden className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                {strings.loadingSlots}
              </p>
            )}
            {current && availableKeys.length === 0 ? (
              <p className="text-sm text-dark/60" role="status">
                {strings.noSlotsMonth}
              </p>
            ) : null}
            {daySlots.length > 0 ? (
              <div role="group" aria-labelledby="booking-time-label" className="grid grid-cols-4 gap-2">
                {daySlots.map((slot) => {
                  const selected = slot === activeStart
                  return (
                    <button
                      key={slot}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedStart(slot)}
                      className={cn(
                        'h-10 rounded-lg border text-sm font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-light',
                        selected
                          ? 'border-teal-light bg-teal-light font-bold text-dark'
                          : 'border-dark/10 text-dark/70 hover:border-teal-light hover:bg-teal-light/10',
                      )}
                    >
                      {timeOf(slot)}
                    </button>
                  )
                })}
              </div>
            ) : null}
            {current?.fallback ? <p className="text-xs text-dark/60">{strings.slotsError}</p> : null}
          </div>

          <div className="rounded-xl border border-teal-light/40 bg-teal-light/20 p-4">
            <p className="text-sm font-semibold text-dark">{strings.callTitle}</p>
            <p className="mt-1 text-sm text-dark/80">
              <Video aria-hidden className="mr-1.5 inline h-4 w-4 text-dark" />
              {strings.callDetail}
            </p>
          </div>
          <Button
            type="button"
            size="lg"
            className="w-full"
            onClick={handleConfirm}
            disabled={!activeStart}
          >
            {strings.confirm}
          </Button>
        </div>
      </div>
    </div>
  )
}
