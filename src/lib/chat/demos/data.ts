// Negocios ficticios de las demos de bots. Nada de esto es real ni se guarda.

export const DEMO_IDS = ['tienda', 'agenda', 'servicios'] as const
export type DemoId = (typeof DEMO_IDS)[number]
export type DemoLocale = 'es' | 'en'
type Text = Record<DemoLocale, string>

export const isDemoId = (value: unknown): value is DemoId =>
  typeof value === 'string' && (DEMO_IDS as readonly string[]).includes(value)

export type Product = { id: string; emoji: string; name: Text; detail: Text; price: number; tags: string[] }

export const STORE_NAME = 'Aurora Store'
export const FREE_SHIPPING_FROM = 250_000

export const PRODUCTS: Product[] = [
  {
    id: 'blusa-lino',
    emoji: '👚',
    name: { es: 'Blusa de lino beige', en: 'Beige linen blouse' },
    detail: { es: 'Tallas S, M y L', en: 'Sizes S, M and L' },
    price: 89_900,
    tags: ['ropa', 'clothes', 'blusa', 'blouse', 'mujer', 'women'],
  },
  {
    id: 'jean-recto',
    emoji: '👖',
    name: { es: 'Jean recto azul', en: 'Straight blue jeans' },
    detail: { es: 'Tallas 6 a 16', en: 'Sizes 6 to 16' },
    price: 129_900,
    tags: ['ropa', 'clothes', 'jean', 'pantalón', 'pants'],
  },
  {
    id: 'tenis-urbanos',
    emoji: '👟',
    name: { es: 'Tenis urbanos blancos', en: 'White urban sneakers' },
    detail: { es: 'Tallas 35 a 43', en: 'Sizes 35 to 43' },
    price: 189_900,
    tags: ['calzado', 'shoes', 'tenis', 'sneakers', 'zapatos'],
  },
  {
    id: 'bolso-cuero',
    emoji: '👜',
    name: { es: 'Bolso de cuero café', en: 'Brown leather bag' },
    detail: { es: 'Cuero genuino, 30 × 25 cm', en: 'Genuine leather, 30 × 25 cm' },
    price: 159_900,
    tags: ['accesorios', 'accessories', 'bolso', 'bag'],
  },
  {
    id: 'vela-vainilla',
    emoji: '🕯️',
    name: { es: 'Vela aromática de vainilla', en: 'Vanilla scented candle' },
    detail: { es: '40 horas de duración', en: '40-hour burn time' },
    price: 39_900,
    tags: ['hogar', 'home', 'vela', 'candle', 'regalo', 'gift'],
  },
  {
    id: 'cojin-tejido',
    emoji: '🛋️',
    name: { es: 'Cojín tejido a mano', en: 'Hand-knit cushion' },
    detail: { es: '45 × 45 cm, crudo', en: '45 × 45 cm, natural' },
    price: 59_900,
    tags: ['hogar', 'home', 'cojín', 'cushion', 'decoración', 'decor'],
  },
]

const MAIN_CITIES = ['bogota', 'medellin', 'cali', 'barranquilla']

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()

export function shippingFor(city: string, subtotal: number): { cost: number; days: Text } {
  const main = MAIN_CITIES.includes(normalize(city))
  const cost = subtotal >= FREE_SHIPPING_FROM ? 0 : main ? 12_000 : 18_000
  return {
    cost,
    days: main ? { es: '1 a 2 días hábiles', en: '1 to 2 business days' } : { es: '3 a 5 días hábiles', en: '3 to 5 business days' },
  }
}

export function searchProducts(query: string): Product[] {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return PRODUCTS
  const matches = PRODUCTS.filter((product) => {
    const haystack = normalize([product.name.es, product.name.en, ...product.tags].join(' '))
    return words.some((word) => haystack.includes(word))
  })
  return matches.length > 0 ? matches : PRODUCTS
}

export type Offering = { id: string; name: Text; detail: Text; price: number }

export const COACH_NAME = 'Valentina Ríos'

export const COACH_SERVICES: Offering[] = [
  {
    id: 'diagnostico',
    name: { es: 'Sesión de diagnóstico', en: 'Discovery session' },
    detail: { es: '30 min por videollamada', en: '30 min video call' },
    price: 0,
  },
  {
    id: 'mentoria',
    name: { es: 'Mentoría 1:1', en: '1:1 mentoring' },
    detail: { es: '60 min por videollamada', en: '60 min video call' },
    price: 250_000,
  },
  {
    id: 'programa',
    name: { es: 'Programa Marca Personal (4 semanas)', en: 'Personal Brand Program (4 weeks)' },
    detail: { es: '4 sesiones + plan de contenido', en: '4 sessions + content plan' },
    price: 890_000,
  },
]

export const COMPANY_NAME = 'Orbe Servicios'

export type CompanyService = { id: string; name: Text; base: [number, number]; weeks: [number, number] }

export const COMPANY_SERVICES: CompanyService[] = [
  {
    id: 'software',
    name: { es: 'Desarrollo de software a la medida', en: 'Custom software development' },
    base: [15_000_000, 40_000_000],
    weeks: [8, 16],
  },
  {
    id: 'consultoria',
    name: { es: 'Consultoría de procesos', en: 'Process consulting' },
    base: [6_000_000, 15_000_000],
    weeks: [4, 8],
  },
  {
    id: 'capacitacion',
    name: { es: 'Capacitación corporativa', en: 'Corporate training' },
    base: [3_000_000, 8_000_000],
    weeks: [2, 4],
  },
]

export const COMPANY_SIZE_FACTOR = { pequena: 1, mediana: 1.5, grande: 2.2 } as const
export type CompanySize = keyof typeof COMPANY_SIZE_FACTOR
export const URGENT_FACTOR = 1.2
