'use client'

import type { ReactNode } from 'react'
import { Button, type ButtonVariant } from '@/components/ui/Button'
import { WhatsAppIcon } from '@/components/ui/social-icons'
import { trackLead } from '@/lib/analytics'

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
