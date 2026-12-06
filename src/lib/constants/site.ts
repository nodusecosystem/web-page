export const SITE_NAME = 'NODUS ECOSYSTEM'
export const SITE_TAGLINE = 'digital strategy'
export const SITE_ALTERNATE_NAMES = ['NODUS', 'Nodus Ecosystem', 'Nodus Digital', 'nodus: digital strategy']
export const RELATED_SEARCH_TERMS = {
  es: [
    'agencia de marketing digital',
    'agencia de pauta digital',
    'agencia de desarrollo web',
    'agencia SEO',
    'agencia de automatización con IA',
  ],
  en: [
    'digital marketing agency',
    'paid media agency',
    'web development agency',
    'SEO agency',
    'AI automation agency',
  ],
} as const

export const SITE_URL = 'https://nodusecosystem.com'
export const SITE_LOGO_PATH = '/isotipo.png'
export const OG_IMAGE = { path: '/images/og-image.jpg', width: 1200, height: 630 } as const

export const CRM_URL = 'https://crm.nodusecosystem.com'

export const GA_MEASUREMENT_ID = 'G-KHHHJZD9LB'

export const CONTACT_EMAIL = 'info@nodusecosystem.com'
export const CONTACT_PHONE = '+57 312 8873065'
export const CONTACT_COUNTRY = 'Colombia'
export const CONTACT_COUNTRY_CODE = 'CO'

export const BUSINESS_HOURS = {
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  opens: '09:00',
  closes: '18:00',
} as const

export const SERVICE_AREA = [
  { type: 'Place', name: 'Latin America' },
  { type: 'Place', name: 'North America' },
  { type: 'Country', name: 'Colombia' },
  { type: 'Country', name: 'Mexico' },
  { type: 'Country', name: 'United States' },
  { type: 'Country', name: 'Canada' },
] as const

export const WHATSAPP_NUMBER = CONTACT_PHONE.replace(/\D/g, '')

export const buildWhatsAppLink = (message: string): string =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`

export const SOCIAL_LINKS = {
  linkedin: 'https://www.linkedin.com/company/nodusecosystem',
  instagram: 'https://www.instagram.com/nodusecosystem',
  facebook: 'https://www.facebook.com/share/19WHZyaD8q/',
}
