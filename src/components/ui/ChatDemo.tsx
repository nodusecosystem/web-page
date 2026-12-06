'use client'

import { RotateCcw } from 'lucide-react'
import { useMemo, useRef } from 'react'
import { useChatPlayback, type DemoSender } from '@/lib/chat/use-chat-playback'
import { cn } from '@/lib/cn'
import { format } from '@/lib/format'

export type DemoMessage = { from: string; text: string }

type ChatDemoProps = {
  name: string
  business: string
  messages: readonly DemoMessage[]
  labels: { online: string; typing: string; replayLabel: string }
}

const senderOf = (message: DemoMessage): DemoSender => (message.from === 'bot' ? 'bot' : 'user')

function TypingBubble() {
  return (
    <li
      aria-hidden
      data-testid="chat-demo-typing"
      className="flex w-fit gap-1 rounded-2xl rounded-bl-sm border border-dark/10 bg-white px-4 py-3"
    >
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="h-1.5 w-1.5 rounded-full bg-dark/60 motion-safe:animate-bounce"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </li>
  )
}

/** Teléfono con una conversación de WhatsApp que se escribe sola al entrar en pantalla. */
export function ChatDemo({ name, business, messages, labels }: Readonly<ChatDemoProps>) {
  const ref = useRef<HTMLDivElement>(null)
  const senders = useMemo(() => messages.map(senderOf), [messages])
  const { visible, typing, done, replay } = useChatPlayback(senders, ref)

  return (
    <div ref={ref} className="mx-auto w-full max-w-sm rounded-[2.25rem] bg-dark p-2.5 shadow-xl">
      <div className="flex items-center gap-3 rounded-t-[1.75rem] px-4 pt-3 pb-3 text-white">
        <span
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-light font-display text-lg font-bold text-dark"
        >
          {name.charAt(0)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display font-bold">{name}</p>
          <p className="truncate text-xs text-white/70">
            {business} · {typing ? labels.typing : labels.online}
          </p>
        </div>
        <button
          type="button"
          onClick={replay}
          aria-label={format(labels.replayLabel, { name })}
          className={cn(
            'rounded-full p-2 text-white/70 transition-opacity hover:text-teal-light focus-visible:outline-2 focus-visible:outline-teal-light',
            done ? 'opacity-100' : 'pointer-events-none opacity-0',
          )}
        >
          <RotateCcw aria-hidden className="h-4 w-4" />
        </button>
      </div>
      <ol className="flex h-112 flex-col justify-end gap-2 overflow-hidden rounded-[1.75rem] bg-teal-light/15 p-4 [mask-image:linear-gradient(to_bottom,transparent,black_3rem)]">
        {messages.slice(0, visible).map((message) => (
          <li
            key={message.text}
            className={cn(
              'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed text-dark motion-safe:animate-message-in',
              senderOf(message) === 'bot'
                ? 'self-start rounded-bl-sm border border-dark/10 bg-white'
                : 'self-end rounded-br-sm bg-teal-light',
            )}
          >
            {message.text}
          </li>
        ))}
        {typing ? <TypingBubble /> : null}
      </ol>
    </div>
  )
}
