'use client'

import { MessageCircle, X } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import type { LauncherStrings } from '@/components/chat/types'
import { useChatStore } from '@/lib/chat/chat-store'
import { cn } from '@/lib/cn'
import { usePrefersReducedMotion } from '@/lib/use-reduced-motion'

const PULSE_INTERVAL_MS = 10_000

const loadPanel = () => import('@/components/chat/ChatPanel').then((module) => module.ChatPanel)
const ChatPanel = dynamic(loadPanel, { ssr: false })

type ChatLauncherProps = {
  strings: LauncherStrings
  locale: string
  privacyHref: string
}

/** Botón flotante del asistente de IA. El panel (y su JS) solo se carga al abrirlo. */
export function ChatLauncher({ strings, locale, privacyHref }: Readonly<ChatLauncherProps>) {
  const open = useChatStore((state) => state.open)
  const openChat = useChatStore((state) => state.openChat)
  const closeChat = useChatStore((state) => state.closeChat)
  const [mounted, setMounted] = useState(false)
  const [pulse, setPulse] = useState(0)
  const reduceMotion = usePrefersReducedMotion()
  const buttonRef = useRef<HTMLButtonElement>(null)

  if (open && !mounted) setMounted(true)

  // Un pulso al aparecer y otro cada 10 s mientras el chat está cerrado.
  useEffect(() => {
    if (reduceMotion || open) return
    const timer = window.setInterval(() => setPulse((count) => count + 1), PULSE_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [reduceMotion, open])

  const close = () => {
    closeChat()
    buttonRef.current?.focus()
  }

  return (
    <>
      {mounted ? (
        <ChatPanel
          open={open}
          onClose={close}
          closeLabel={strings.closeLabel}
          locale={locale}
          privacyHref={privacyHref}
        />
      ) : null}
      <button
        ref={buttonRef}
        type="button"
        aria-label={open ? strings.closeLabel : strings.launcherLabel}
        aria-expanded={open}
        aria-controls="ai-chat"
        onClick={open ? close : openChat}
        onPointerEnter={() => void loadPanel()}
        onFocus={() => void loadPanel()}
        className={cn(
          'group fixed right-7 bottom-5 z-50 flex items-center gap-3 motion-safe:animate-fade-in-late md:right-8 md:bottom-6',
          open && 'max-sm:hidden',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'pointer-events-none hidden translate-x-2 rounded-full bg-dark px-4 py-2 text-sm font-medium text-white opacity-0 shadow-lg transition-all duration-200 md:block',
            !open && 'group-hover:translate-x-0 group-hover:opacity-100',
          )}
        >
          {strings.launcherTooltip}
        </span>
        <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-teal-light text-dark shadow-lg transition-transform duration-200 group-hover:scale-105">
          {open ? null : (
            <span
              key={pulse}
              aria-hidden
              data-testid="chat-pulse"
              className={cn(
                'absolute inset-0 hidden rounded-full bg-teal-light opacity-60 motion-safe:animate-ping-once sm:block',
                pulse === 0 && '[animation-delay:1400ms]',
              )}
            />
          )}
          {open ? (
            <X aria-hidden className="relative h-6 w-6" />
          ) : (
            <MessageCircle aria-hidden className="relative h-6 w-6" />
          )}
        </span>
      </button>
    </>
  )
}
