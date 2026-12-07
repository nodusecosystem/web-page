// Tarjetas que las demos muestran en el chat (contrato cliente/servidor, sin dependencias de servidor).

export type CardItem = { id: string; emoji: string; name: string; detail: string; price: number }
export type CardSlot = { start: string; time: string }

export type DemoCard =
  | { kind: 'products'; items: CardItem[] }
  | { kind: 'shipping'; city: string; cost: number; days: string }
  | { kind: 'order'; lines: { name: string; qty: number; price: number }[]; shipping: number; total: number }
  | { kind: 'slots'; days: { label: string; slots: CardSlot[] }[] }
  | { kind: 'quote'; service: string; min: number; max: number; weeks: [number, number]; qualified: boolean | null }
  | { kind: 'booked'; service: string; when: string }
  | { kind: 'lead'; name: string; contact: string; stage: string; tags: string[]; summary: string }

const KINDS: readonly string[] = ['products', 'shipping', 'order', 'slots', 'quote', 'booked', 'lead']

export const isDemoCard = (value: unknown): value is DemoCard =>
  typeof value === 'object' &&
  value !== null &&
  'kind' in value &&
  typeof value.kind === 'string' &&
  KINDS.includes(value.kind)
