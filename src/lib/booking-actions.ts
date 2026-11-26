'use server'

import { CRM_URL } from '@/lib/constants/site'

// Server Actions del agendador: hablan con el CRM (/api/web/agenda/*) desde el
// servidor con WEB_BOOKING_SECRET, que nunca llega al navegador. El CRM es
// quien valida la franja, aplica los topes y crea la reunión con Meet.

const TIMEOUT_MS = 10_000
const MAX_RANGE_MS = 42 * 86_400_000
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/

function crmRequest(path: string, init: RequestInit = {}): Promise<Response> | null {
  const secret = process.env.WEB_BOOKING_SECRET
  if (!secret) return null
  const base = process.env.CRM_BOOKING_URL || CRM_URL
  return fetch(`${base}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      ...init.headers,
      authorization: `Bearer ${secret}`,
      'content-type': 'application/json',
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
}

export type SlotsResult = { ok: true; slots: string[] } | { ok: false }

/** Inicios (ISO) de las franjas libres entre `from` y `to`. */
export async function getBookingSlots(from: string, to: string): Promise<SlotsResult> {
  if (!ISO.test(from) || !ISO.test(to)) return { ok: false }
  const span = Date.parse(to) - Date.parse(from)
  if (!(span > 0) || span > MAX_RANGE_MS) return { ok: false }
  try {
    const request = crmRequest(
      `/api/web/agenda/franjas?desde=${encodeURIComponent(from)}&hasta=${encodeURIComponent(to)}`,
    )
    if (!request) return { ok: false }
    const response = await request
    if (!response.ok) return { ok: false }
    const payload = (await response.json().catch(() => null)) as { franjas?: unknown } | null
    const slots = Array.isArray(payload?.franjas)
      ? payload.franjas.filter((slot): slot is string => typeof slot === 'string' && ISO.test(slot))
      : []
    return { ok: true, slots }
  } catch (error) {
    console.error('[booking] franjas:', error instanceof Error ? error.message : error)
    return { ok: false }
  }
}

export type BookCallInput = {
  start: string
  name: string
  email: string
  website: string
  challenge: string
  message: string
  locale: string
}

export type BookCallResult =
  /** Reunión creada: el lead recibe la invitación de Google. */
  | { status: 'booked' }
  /** La franja se ocupó: hay que elegir otra. */
  | { status: 'taken' }
  /** El CRM no la agendó (correo con llamada ya agendada, tope o fallo): sigue por correo. */
  | { status: 'failed' }

const clip = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''

export async function bookCall(input: BookCallInput): Promise<BookCallResult> {
  if (!ISO.test(clip(input.start, 40))) return { status: 'failed' }
  try {
    const request = crmRequest('/api/web/agenda/reservas', {
      method: 'POST',
      body: JSON.stringify({
        inicio: clip(input.start, 40),
        nombre: clip(input.name, 120),
        correo: clip(input.email, 254),
        sitioWeb: clip(input.website, 300),
        reto: clip(input.challenge, 300),
        mensaje: clip(input.message, 2000),
        idioma: input.locale === 'en' ? 'en' : 'es',
      }),
    })
    if (!request) return { status: 'failed' }
    const response = await request
    if (response.ok) return { status: 'booked' }
    const payload = (await response.json().catch(() => null)) as { codigo?: string } | null
    if (response.status === 409 && payload?.codigo === 'unavailable') return { status: 'taken' }
    console.error('[booking] reserva no creada:', response.status, payload?.codigo ?? '')
    return { status: 'failed' }
  } catch (error) {
    console.error('[booking] reserva:', error instanceof Error ? error.message : error)
    return { status: 'failed' }
  }
}
