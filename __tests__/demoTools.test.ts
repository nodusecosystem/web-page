import { describe, expect, it, vi } from 'vitest'
import { FREE_SHIPPING_FROM } from '@/lib/chat/demos/data'
import { demoSlots, runDemoTool } from '@/lib/chat/demos/tools'

vi.mock('next/root-params', () => ({ lang: () => Promise.resolve('es') }))

// Jueves 10 de diciembre de 2026, 12:00 en Colombia.
const NOW = new Date('2026-12-10T17:00:00.000Z')
const customer = { nombre: 'Ana Prueba', whatsapp: '+57 300 1234567', resumen: 'Quiere tenis para regalo' }

describe('tienda demo tools', () => {
  it('searches the catalog and shows product cards', () => {
    const outcome = runDemoTool('tienda', 'buscar_productos', { consulta: 'tenis' }, 'es', NOW)
    expect(outcome.cards[0]).toMatchObject({ kind: 'products', items: [{ id: 'tenis-urbanos', price: 189_900 }] })
  })

  it('charges shipping by city and makes it free above the threshold', () => {
    const paid = runDemoTool('tienda', 'calcular_envio', { ciudad: 'Medellín', subtotal: 100_000 }, 'es', NOW)
    const free = runDemoTool('tienda', 'calcular_envio', { ciudad: 'Pasto', subtotal: FREE_SHIPPING_FROM }, 'es', NOW)
    expect(paid.cards[0]).toMatchObject({ kind: 'shipping', cost: 12_000 })
    expect(free.cards[0]).toMatchObject({ kind: 'shipping', cost: 0 })
  })

  it('quotes the order with shipping and total without closing the sale', () => {
    const outcome = runDemoTool('tienda', 'cotizar_pedido', { items: [{ id: 'vela-vainilla', cantidad: 2 }], ciudad: 'Cali' }, 'es', NOW)
    expect(outcome.cards).toEqual([
      { kind: 'order', lines: [{ name: 'Vela aromática de vainilla', qty: 2, price: 39_900 }], shipping: 12_000, total: 91_800 },
    ])
    expect(outcome.closing).toBeUndefined()
    expect(runDemoTool('tienda', 'cotizar_pedido', { items: [{ id: 'nope', cantidad: 1 }], ciudad: 'Cali' }, 'es', NOW).isError).toBe(true)
  })

  it('closes the demo with the CRM lead and hands off to the NODUS booking', () => {
    const outcome = runDemoTool('tienda', 'cerrar_demo', customer, 'es', NOW)
    expect(outcome.closing).toBe(true)
    expect(outcome.cards).toEqual([expect.objectContaining({ kind: 'lead', name: 'Ana Prueba', stage: 'Listo para pagar' })])
    expect(outcome.content).toMatch(/agendador real de NODUS/)
    expect(runDemoTool('tienda', 'cerrar_demo', { resumen: 'x' }, 'es', NOW).isError).toBe(true)
    expect(runDemoTool('tienda', 'crear_pedido', {}, 'es', NOW).isError).toBe(true)
  })
})

describe('agenda demo tools', () => {
  it('offers slots only on upcoming business days', () => {
    const slots = demoSlots(NOW)
    expect(slots.length).toBeGreaterThan(0)
    for (const slot of slots) {
      expect(slot.getTime()).toBeGreaterThan(NOW.getTime())
      expect([0, 6]).not.toContain(new Date(slot.getTime() - 5 * 3_600_000).getUTCDay())
    }
  })

  it('has no fictional booking: the close goes to NODUS', () => {
    expect(runDemoTool('agenda', 'agendar', {}, 'es', NOW).isError).toBe(true)
    expect(runDemoTool('agenda', 'cerrar_demo', customer, 'es', NOW).closing).toBe(true)
  })
})

describe('servicios demo tools', () => {
  it('quotes a range scaled by company size and urgency and qualifies the budget', () => {
    const outcome = runDemoTool(
      'servicios',
      'cotizar',
      { servicio_id: 'consultoria', tamano: 'mediana', urgente: true, presupuesto_cop: 5_000_000 },
      'es',
      NOW,
    )
    expect(outcome.cards[0]).toMatchObject({ kind: 'quote', min: 10_800_000, max: 27_000_000, qualified: false })
  })

  it('tags qualified leads in the CRM card', () => {
    const outcome = runDemoTool('servicios', 'cerrar_demo', { ...customer, calificado: true }, 'en', NOW)
    expect(outcome.cards[0]).toMatchObject({ kind: 'lead', stage: 'Ready for a meeting', tags: ['Services company', 'Quote', 'Qualified'] })
  })
})

describe('demo page', () => {
  it('is reachable but kept out of search results', async () => {
    const { generateMetadata } = await import('@/app/[lang]/(site)/demo/page')
    const metadata = await generateMetadata()
    expect(metadata.robots).toEqual({ index: false, follow: true })
    expect(metadata.alternates?.canonical).toBe('/es/demo')
  })
})
