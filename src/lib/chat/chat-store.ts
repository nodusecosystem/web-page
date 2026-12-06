'use client'

import { create } from 'zustand'

type ChatState = {
  open: boolean
  openChat: () => void
  closeChat: () => void
}

export const useChatStore = create<ChatState>((set) => ({
  open: false,
  openChat: () => set({ open: true }),
  closeChat: () => set({ open: false }),
}))
