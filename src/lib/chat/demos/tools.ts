import type Anthropic from '@anthropic-ai/sdk'
import { BOOKING_TIME_ZONE, colombiaInstant, todayInColombia, timeOf } from '@/lib/booking-slots'
import type { CardSlot, DemoCard } from '@/lib/chat/demos/cards'
import {
  COACH_SERVICES,
  COMPANY_SERVICES,
  COMPANY_SIZE_FACTOR,
  PRODUCTS,
  URGENT_FACTOR,
  searchProducts,
  shippingFor,
  type CompanySize,
  type DemoId,
  type DemoLocale,
} from '@/lib/chat/demos/data'

/** `closing`: la demo terminó y el chat debe abrir el agendador real de NODUS. */
export type ToolOutcome = { content: string; cards: DemoCard[]; isError?: boolean; closing?: boolean }
type Input = Record<string, unknown>
type Executor = (input: Input, locale: DemoLocale, now: Date) => ToolOutcome

const DEMO_DAYS = 5
const DEMO_HOURS = [9, 11, 15, 17]
const MAX_TEXT = 200
const MAX_ITEMS = 10

const text = (input: Input, key: string): string =>
  typeof input[key] === 'string' ? input[key].trim().slice(0, MAX_TEXT) : ''
const number = (input: Input, key: string): number | null =>
  typeof input[key] === 'number' && Number.isFinite(input[key]) ? input[key] : null

const ok = (data: unknown, cards: DemoCard[] = []): ToolOutcome => ({ content: JSON.stringify(data), cards })
const fail = (message: string): ToolOutcome => ({ content: message, cards: [], isError: true })

const L = {
  stage: {
    tienda: { es: 'Listo para pagar', en: 'Ready to pay' },
    agenda: { es: 'Listo para agendar', en: 'Ready to book' },
    servicios: { es: 'Listo para reunión', en: 'Ready for a meeting' },
  },
  tags: {
    tienda: { es: ['Tienda online', 'Pedido por WhatsApp'], en: ['Online store', 'WhatsApp order'] },
    agenda: { es: ['Marca personal', 'Agenda'], en: ['Personal brand', 'Booking'] },
    servicios: { es: ['Empresa de servicios', 'Cotización'], en: ['Services company', 'Quote'] },
    qualified: { es: 'Calificado', en: 'Qualified' },
  },
} as const

const CLOSING_NOTE =
  'Demo cerrada: el usuario ya ve el lead tal como llegaría al CRM y el agendador real de NODUS ECOSYSTEM. Invítalo en una o dos frases a elegir un horario en ese agendador para una llamada gratuita con NODUS. No pidas más datos.'

const dayLabel = (locale: DemoLocale, instant: Date) =>
  new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: BOOKING_TIME_ZONE }).format(
    instant,
  )

/** Próximos días hábiles con franjas fijas; algunas aparecen ocupadas para que se vea real. */
export function demoSlots(now: Date): Date[] {
  const today = todayInColombia(now)
  const slots: Date[] = []
  for (let offset = 1; slots.length < DEMO_DAYS * DEMO_HOURS.length && offset < 14; offset++) {
    const day = colombiaInstant(today.year, today.month, today.day + offset)
    const weekday = day.getUTCDay()
    if (weekday === 0 || weekday === 6) continue
    DEMO_HOURS.forEach((hour, index) => {
      if ((offset + index) % 3 === 0) return
      slots.push(colombiaInstant(today.year, today.month, today.day + offset, hour))
    })
    if (new Set(slots.map((slot) => slot.toISOString().slice(0, 10))).size >= DEMO_DAYS) break
  }
  return slots
}

function slotsCard(locale: DemoLocale, slots: Date[]): DemoCard {
  const days = new Map<string, CardSlot[]>()
  for (const slot of slots) {
    const label = dayLabel(locale, slot)
    days.set(label, [...(days.get(label) ?? []), { start: slot.toISOString(), time: timeOf(slot) }])
  }
  return { kind: 'slots', days: [...days].map(([label, daySlots]) => ({ label, slots: daySlots })) }
}

const leadCard = (input: Input, stage: string, tags: readonly string[]): DemoCard => ({
  kind: 'lead',
  name: text(input, 'nombre'),
  contact: [text(input, 'whatsapp'), text(input, 'correo')].filter(Boolean).join(' · '),
  stage,
  tags: [...tags],
  summary: text(input, 'resumen'),
})

const verDisponibilidad: Executor = (_input, locale, now) => {
  const slots = demoSlots(now)
  return ok(
    slots.map((slot) => ({ inicio: slot.toISOString(), dia: dayLabel(locale, slot), hora: timeOf(slot) })),
    [slotsCard(locale, slots)],
  )
}

function cerrarDemo(demo: DemoId): Executor {
  return (input, locale) => {
    if (!text(input, 'nombre') || !text(input, 'whatsapp')) return fail('Faltan nombre y whatsapp del cliente.')
    const tags: string[] = [...L.tags[demo][locale]]
    if (input.calificado === true) tags.push(L.tags.qualified[locale])
    return { ...ok(CLOSING_NOTE, [leadCard(input, L.stage[demo][locale], tags)]), closing: true }
  }
}

const TIENDA: Record<string, Executor> = {
  buscar_productos: (input, locale) => {
    const products = searchProducts(text(input, 'consulta'))
    return ok(
      products.map((product) => ({ id: product.id, nombre: product.name[locale], detalle: product.detail[locale], precio_cop: product.price })),
      [
        {
          kind: 'products',
          items: products.map((product) => ({
            id: product.id,
            emoji: product.emoji,
            name: product.name[locale],
            detail: product.detail[locale],
            price: product.price,
          })),
        },
      ],
    )
  },
  calcular_envio: (input, locale) => {
    const city = text(input, 'ciudad')
    if (!city) return fail('Falta la ciudad.')
    const shipping = shippingFor(city, number(input, 'subtotal') ?? 0)
    return ok({ ciudad: city, costo_cop: shipping.cost, tiempo: shipping.days[locale] }, [
      { kind: 'shipping', city, cost: shipping.cost, days: shipping.days[locale] },
    ])
  },
  cotizar_pedido: (input, locale) => {
    const raw = Array.isArray(input.items) ? input.items.slice(0, MAX_ITEMS) : []
    const lines = raw.flatMap((item: unknown) => {
      if (typeof item !== 'object' || item === null) return []
      const entry = item as Input
      const product = PRODUCTS.find((candidate) => candidate.id === text(entry, 'id'))
      const qty = Math.min(Math.max(Math.round(number(entry, 'cantidad') ?? 1), 1), 20)
      return product ? [{ name: product.name[locale], qty, price: product.price }] : []
    })
    if (lines.length === 0) return fail('El pedido no tiene productos válidos: usa ids de buscar_productos.')
    const subtotal = lines.reduce((sum, line) => sum + line.qty * line.price, 0)
    const shipping = shippingFor(text(input, 'ciudad'), subtotal).cost
    const total = subtotal + shipping
    return ok({ subtotal_cop: subtotal, envio_cop: shipping, total_cop: total }, [{ kind: 'order', lines, shipping, total }])
  },
  cerrar_demo: cerrarDemo('tienda'),
}

const AGENDA: Record<string, Executor> = {
  ver_servicios: (_input, locale) =>
    ok(
      COACH_SERVICES.map((service) => ({ id: service.id, nombre: service.name[locale], detalle: service.detail[locale], precio_cop: service.price })),
      [
        {
          kind: 'products',
          items: COACH_SERVICES.map((service) => ({
            id: service.id,
            emoji: '✨',
            name: service.name[locale],
            detail: service.detail[locale],
            price: service.price,
          })),
        },
      ],
    ),
  ver_disponibilidad: verDisponibilidad,
  cerrar_demo: cerrarDemo('agenda'),
}

const SERVICIOS: Record<string, Executor> = {
  ver_servicios: (_input, locale) =>
    ok(COMPANY_SERVICES.map((service) => ({ id: service.id, nombre: service.name[locale] }))),
  cotizar: (input, locale) => {
    const service = COMPANY_SERVICES.find((entry) => entry.id === text(input, 'servicio_id'))
    const size = text(input, 'tamano') as CompanySize
    if (!service) return fail('servicio_id no válido: usa uno de ver_servicios.')
    if (!(size in COMPANY_SIZE_FACTOR)) return fail('tamano debe ser pequena, mediana o grande.')
    const factor = COMPANY_SIZE_FACTOR[size] * (input.urgente === true ? URGENT_FACTOR : 1)
    const round = (value: number) => Math.round((value * factor) / 100_000) * 100_000
    const [min, max] = [round(service.base[0]), round(service.base[1])]
    const budget = number(input, 'presupuesto_cop')
    const qualified = budget === null ? null : budget >= min
    return ok({ servicio: service.name[locale], rango_cop: [min, max], semanas: service.weeks, calificado: qualified }, [
      { kind: 'quote', service: service.name[locale], min, max, weeks: service.weeks, qualified },
    ])
  },
  cerrar_demo: cerrarDemo('servicios'),
}

const EXECUTORS: Record<DemoId, Record<string, Executor>> = { tienda: TIENDA, agenda: AGENDA, servicios: SERVICIOS }

export function runDemoTool(demo: DemoId, name: string, input: unknown, locale: DemoLocale, now = new Date()): ToolOutcome {
  const executor = EXECUTORS[demo][name]
  if (!executor) return fail(`Herramienta desconocida: ${name}`)
  const safeInput = typeof input === 'object' && input !== null ? (input as Input) : {}
  return executor(safeInput, locale, now)
}

const objectSchema = (
  properties: Record<string, unknown>,
  required: string[] = [],
): Anthropic.Tool.InputSchema => ({ type: 'object', properties, required, additionalProperties: false })

const CLOSE: Anthropic.Tool = {
  name: 'cerrar_demo',
  description:
    'Cierre de la demo: en vez de cerrar la venta, muestra el lead tal como llegaría al CRM y abre el agendador real de NODUS para que el usuario agende una llamada. Úsala cuando el cliente ya decidió y dio nombre y WhatsApp.',
  input_schema: {
    type: 'object',
    properties: {
      nombre: { type: 'string', description: 'Nombre del cliente.' },
      whatsapp: { type: 'string', description: 'WhatsApp del cliente.' },
      correo: { type: 'string' },
      resumen: { type: 'string', description: 'Una frase con lo que el cliente quiere, para el CRM.' },
      calificado: { type: 'boolean', description: 'Si el presupuesto calificó (solo empresa de servicios).' },
    },
    required: ['nombre', 'whatsapp', 'resumen'],
    additionalProperties: false,
  },
}
const AVAILABILITY: Anthropic.Tool = {
  name: 'ver_disponibilidad',
  description: 'Horarios libres de los próximos días hábiles (hora de Colombia) del negocio ficticio.',
  input_schema: objectSchema({}),
}

export const DEMO_TOOLS: Record<DemoId, Anthropic.Tool[]> = {
  tienda: [
    {
      name: 'buscar_productos',
      description: 'Busca en el catálogo y muestra los productos con foto, detalle y precio. Sin consulta, muestra todo.',
      input_schema: objectSchema({ consulta: { type: 'string', description: 'Lo que busca el cliente.' } }),
    },
    {
      name: 'calcular_envio',
      description: 'Calcula costo y tiempo de envío a una ciudad de Colombia para un subtotal.',
      input_schema: objectSchema(
        { ciudad: { type: 'string' }, subtotal: { type: 'number', description: 'Subtotal en COP.' } },
        ['ciudad', 'subtotal'],
      ),
    },
    {
      name: 'cotizar_pedido',
      description: 'Muestra el resumen del pedido (productos, envío y total) para que el cliente lo confirme.',
      input_schema: objectSchema(
        {
          items: {
            type: 'array',
            items: objectSchema({ id: { type: 'string' }, cantidad: { type: 'number' } }, ['id', 'cantidad']),
          },
          ciudad: { type: 'string' },
        },
        ['items', 'ciudad'],
      ),
    },
    CLOSE,
  ],
  agenda: [
    {
      name: 'ver_servicios',
      description: 'Muestra los servicios con duración y precio.',
      input_schema: objectSchema({}),
    },
    AVAILABILITY,
    CLOSE,
  ],
  servicios: [
    {
      name: 'ver_servicios',
      description: 'Lista los servicios de la empresa.',
      input_schema: objectSchema({}),
    },
    {
      name: 'cotizar',
      description: 'Calcula un rango de precio y plazo según servicio, tamaño de la empresa y urgencia, y si el presupuesto califica.',
      input_schema: objectSchema(
        {
          servicio_id: { type: 'string' },
          tamano: { type: 'string', enum: ['pequena', 'mediana', 'grande'] },
          urgente: { type: 'boolean' },
          presupuesto_cop: { type: 'number', description: 'Presupuesto del cliente en COP, si lo dio.' },
        },
        ['servicio_id', 'tamano', 'urgente'],
      ),
    },
    CLOSE,
  ],
}
