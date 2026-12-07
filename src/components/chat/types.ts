import type { DemoCard } from '@/lib/chat/demos/cards'
import type { ChatAction } from '@/lib/chat/protocol'
import type chatEs from '@/lib/i18n/chat/es.json'
import type { Dictionary } from '@/lib/i18n/dictionaries'

/** Textos del botón flotante: van en el HTML de cada página. */
export type LauncherStrings = Dictionary['chat']
/** Textos del panel: se cargan con el panel, solo al abrir el chat. */
export type ChatStrings = typeof chatEs
export type BookingStrings = ChatStrings['booking']

export type PanelMessage = {
  id: number
  role: 'user' | 'assistant'
  content: string
  action?: ChatAction
  summary?: string
  cards?: DemoCard[]
}
