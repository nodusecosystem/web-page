import { describe, expect, it } from 'vitest'
import { buildSystem } from '@/lib/chat/prompt'

describe('chat system prompt', () => {
  const [stable, localeHint] = buildSystem('es')

  it('sells NODUS only as a single all-in-one monthly plan', () => {
    expect(stable.text).toMatch(/único plan mensual integral/)
    expect(stable.text).toMatch(/Nunca ofrezcas, cotices ni confirmes un servicio por separado/)
  })

  it('presents Nodus CRM as a fully automated ARM sold on its own and quoted on WhatsApp', () => {
    expect(stable.text).toMatch(/Nodus CRM es más que un CRM: es un ARM/)
    expect(stable.text).toMatch(/el software Nodus CRM sí se vende solo/)
    expect(stable.text).toMatch(/nunca des un precio: si el usuario quiere el CRM o el software, usa ofrecer_andrea/)
  })

  it('does not feed the model copy that offers services separately', () => {
    expect(stable.text).not.toMatch(/de forma independiente o combinada|hired independently or combined/)
    expect(stable.text).not.toMatch(/Elige lo que tu negocio necesita hoy|Choose what your business needs today/)
  })

  it('keeps the cached prefix stable and the page language after it', () => {
    expect(stable.cache_control).toEqual({ type: 'ephemeral', ttl: '1h' })
    expect(buildSystem('en')[0].text).toBe(stable.text)
    expect(localeHint.text).toMatch(/español/)
  })
})
