import type { Metadata } from 'next'
import { LEGAL_DOCUMENTS, LEGAL_UPDATED_AT, type LegalDocumentKey } from '@/lib/constants/legal'
import { CONTACT_EMAIL, CONTACT_PHONE, CRM_URL, GA_MEASUREMENT_ID, SITE_URL } from '@/lib/constants/site'
import { format } from '@/lib/format'
import type { Locale } from '@/lib/i18n/dictionaries'
import { buildPageMetadata, samePath } from '@/lib/seo/metadata'

export type LegalBlock = string | { readonly items: readonly string[] }

export type LegalSection = { readonly heading: string; readonly blocks: readonly LegalBlock[] }

const LEGAL_PLACEHOLDERS = {
  email: CONTACT_EMAIL,
  phone: CONTACT_PHONE,
  site: SITE_URL.replace(/^https?:\/\//, ''),
  crmPrivacy: `${CRM_URL.replace(/^https?:\/\//, '')}/privacy`,
  gaCookie: `_ga_${GA_MEASUREMENT_ID.replace(/^G-/, '')}`,
}

/** Sustituye en el copy legal los datos que viven en las constantes del sitio. */
export const fillLegalText = (text: string): string => format(text, LEGAL_PLACEHOLDERS)

export function formatLegalDate(locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(`${LEGAL_UPDATED_AT}T00:00:00Z`),
  )
}

type LegalMetadataInput = {
  documentKey: LegalDocumentKey
  locale: Locale
  title: string
  description: string
}

export function legalMetadata({
  documentKey,
  locale,
  title,
  description,
}: LegalMetadataInput): Metadata {
  return buildPageMetadata({
    locale,
    paths: samePath(LEGAL_DOCUMENTS[documentKey]),
    title,
    description,
  })
}
