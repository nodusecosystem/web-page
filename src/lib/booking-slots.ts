// Franjas del agendador en hora de Colombia (sin dependencias de servidor).
// Colombia no tiene horario de verano: medianoche local = 05:00 UTC todo el año.

export const BOOKING_TIME_ZONE = 'America/Bogota'
const UTC_OFFSET_HOURS = 5
const START_HOURS = [9, 10, 11, 12, 13, 14, 15, 16]
const MIN_NOTICE_MS = 60 * 60_000

const keyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: BOOKING_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: BOOKING_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** Fecha «YYYY-MM-DD» en Colombia. */
export const dateKeyOf = (instant: Date | string): string => keyFormatter.format(new Date(instant))

/** Hora «HH:mm» en Colombia. */
export const timeOf = (instant: Date | string): string => timeFormatter.format(new Date(instant))

export const dayKey = (year: number, month: number, day: number): string =>
  `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`

/** Instante UTC de una hora local de Colombia. */
export const colombiaInstant = (year: number, month: number, day: number, hour = 0): Date =>
  new Date(Date.UTC(year, month, day, hour + UTC_OFFSET_HOURS))

/** Rango del mes en Colombia, en ISO (para pedir las franjas al CRM). */
export function monthRange(year: number, month: number): { from: string; to: string } {
  return {
    from: colombiaInstant(year, month, 1).toISOString(),
    to: colombiaInstant(year, month + 1, 1).toISOString(),
  }
}

/** Año, mes y día de hoy en Colombia. */
export function todayInColombia(now: Date): { year: number; month: number; day: number } {
  const [year, month, day] = dateKeyOf(now).split('-').map(Number)
  return { year, month: month - 1, day }
}

export function groupByDay(slots: readonly string[]): Record<string, string[]> {
  const byDay: Record<string, string[]> = {}
  for (const slot of [...slots].sort()) {
    const key = dateKeyOf(slot)
    byDay[key] = [...(byDay[key] ?? []), slot]
  }
  return byDay
}

/**
 * Si el CRM no responde: días hábiles de 09:00 a 16:00 con 1 h de antelación.
 * La reserva se confirma luego por correo.
 */
export function fallbackSlots(year: number, month: number, now: Date): string[] {
  const slots: string[] = []
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  for (let day = 1; day <= days; day++) {
    const weekday = new Date(Date.UTC(year, month, day)).getUTCDay()
    if (weekday === 0 || weekday === 6) continue
    for (const hour of START_HOURS) {
      const start = colombiaInstant(year, month, day, hour)
      if (start.getTime() >= now.getTime() + MIN_NOTICE_MS) slots.push(start.toISOString())
    }
  }
  return slots
}
