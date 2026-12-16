import { getGtag } from '@/lib/analytics'

export const CONSENT_STORAGE_KEY = 'nodus-cookie-consent'
export const INTERNAL_TRAFFIC_STORAGE_KEY = 'nodus-internal-traffic'
export const OPEN_CONSENT_EVENT = 'nodus:open-cookie-consent'

export type ConsentValue = 'granted' | 'denied'

/** El sitio no hace publicidad: las señales publicitarias de Consent Mode nunca se conceden. */
export const AD_SIGNALS_DENIED = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
} as const

/** EEE, Reino Unido y Suiza: la analítica exige consentimiento previo (opt-in). En el resto es opt-out. */
export const OPT_IN_REGIONS = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV',
  'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH',
] as const

export function storeConsent(value: ConsentValue): void {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, value)
  } catch {
    return
  }
}

export function updateAnalyticsConsent(value: ConsentValue): void {
  getGtag()('consent', 'update', { analytics_storage: value, ...AD_SIGNALS_DENIED })
}

export function openConsentBanner(): void {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))
}
