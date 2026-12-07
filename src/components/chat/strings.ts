import type { ChatStrings } from '@/components/chat/types'
import chatEn from '@/lib/i18n/chat/en.json'
import chatEs from '@/lib/i18n/chat/es.json'

const CHAT_STRINGS: Record<'es' | 'en', ChatStrings> = { es: chatEs, en: chatEn }

/** Textos del panel del chat (y del agendador). Solo los importan componentes que se cargan al abrir un chat. */
export const chatStrings = (locale: string): ChatStrings => CHAT_STRINGS[locale === 'en' ? 'en' : 'es']
