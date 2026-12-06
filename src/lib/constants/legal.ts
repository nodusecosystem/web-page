export const LEGAL_DOCUMENTS = {
  notice: '/aviso-legal',
  privacy: '/politica-de-privacidad',
  cookies: '/politica-de-cookies',
} as const

export type LegalDocumentKey = keyof typeof LEGAL_DOCUMENTS

export const LEGAL_DOCUMENT_KEYS = Object.keys(LEGAL_DOCUMENTS) as LegalDocumentKey[]

/** Fecha de la versión vigente de los tres documentos (texto visible y sitemap). */
export const LEGAL_UPDATED_AT = '2026-12-06'
