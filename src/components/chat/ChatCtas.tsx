'use client'

import { MessageCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button, type ButtonVariant } from '@/components/ui/Button'
import { WhatsAppIcon } from '@/components/ui/social-icons'
import { trackLead } from '@/lib/analytics'
import { useChatStore } from '@/lib/chat/chat-store'

export function OpenChatButton({
  children,
  variant = 'solid',
}: Readonly<{ children: ReactNode; variant?: ButtonVariant }>) {
  const openChat = useChatStore((state) => state.openChat)
  return (
    <Button variant={variant} size="lg" onClick={openChat}>
      <MessageCircle aria-hidden className="h-4 w-4" />
      {children}
    </Button>
  )
}

type AndreaButtonProps = {
  href: string
  placement: string
  children: ReactNode
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
}

export function AndreaButton({
  href,
  placement,
  children,
  variant = 'outline',
  size = 'lg',
}: Readonly<AndreaButtonProps>) {
  return (
    <Button
      variant={variant}
      size={size}
      href={href}
      onClick={() => trackLead('whatsapp', { placement })}
    >
      <WhatsAppIcon className="h-4 w-4" />
      {children}
    </Button>
  )
}
