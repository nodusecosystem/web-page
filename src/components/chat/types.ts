import type { Dictionary } from '@/lib/i18n/dictionaries'
import type { ChatAction } from '@/lib/chat/protocol'

export type ChatStrings = Dictionary['chat']
export type BookingStrings = ChatStrings['booking']

export type PanelMessage = {
  id: number
  role: 'user' | 'assistant'
  content: string
  action?: ChatAction
  summary?: string
}
