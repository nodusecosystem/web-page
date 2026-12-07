'use client'

import { Bot, Send, Sparkles, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState, type KeyboardEvent, type SubmitEvent } from 'react'
import { ChatBooking } from '@/components/chat/ChatBooking'
import { chatStrings } from '@/components/chat/strings'
import type { ChatStrings, PanelMessage } from '@/components/chat/types'
import { WhatsAppIcon } from '@/components/ui/social-icons'
import { trackLead } from '@/lib/analytics'
import { plainText } from '@/lib/chat/plain-text'
import { MAX_MESSAGE_CHARS } from '@/lib/chat/protocol'
import { useChat } from '@/lib/chat/use-chat'
import { cn } from '@/lib/cn'
import { buildWhatsAppLink } from '@/lib/constants/site'
import { localePath } from '@/lib/format'

type ChatPanelProps = {
  open: boolean
  onClose: () => void
  closeLabel: string
  locale: string
  privacyHref: string
}

const CONTEXT_TURNS = 4

function Bubble({ role, children }: Readonly<{ role: PanelMessage['role']; children: React.ReactNode }>) {
  return (
    <div
      className={cn(
        'max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line text-dark',
        role === 'assistant' ? 'self-start rounded-bl-sm bg-teal-light/15' : 'self-end rounded-br-sm bg-teal-light',
      )}
    >
      {children}
    </div>
  )
}

function AndreaCard({ strings, summary }: Readonly<{ strings: ChatStrings['andrea']; summary?: string }>) {
  const message = summary ? `${strings.message}. ${summary}` : strings.message
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-dark/10 bg-white p-4">
      <p className="text-sm font-bold text-dark">{strings.title}</p>
      <p className="text-xs leading-relaxed text-dark/70">{strings.text}</p>
      <a
        href={buildWhatsAppLink(message)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackLead('whatsapp', { placement: 'ai_chat' })}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-teal-light text-sm font-semibold text-dark transition-colors hover:bg-dark hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-light"
      >
        <WhatsAppIcon className="h-4 w-4" />
        {strings.button}
      </a>
    </div>
  )
}

function DemoCard({ strings, href }: Readonly<{ strings: ChatStrings['demo']; href: string }>) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-dark/10 bg-white p-4">
      <p className="text-sm font-bold text-dark">{strings.title}</p>
      <p className="text-xs leading-relaxed text-dark/70">{strings.text}</p>
      <Link
        href={href}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-teal-light text-sm font-semibold text-dark transition-colors hover:bg-dark hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-light"
      >
        <Bot aria-hidden className="h-4 w-4" />
        {strings.button}
      </Link>
    </div>
  )
}

function TypingDots({ label }: Readonly<{ label: string }>) {
  return (
    <div role="status" aria-label={label} className="flex w-fit gap-1 self-start rounded-2xl bg-teal-light/15 px-4 py-3">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          aria-hidden
          className="h-1.5 w-1.5 rounded-full bg-dark/60 motion-safe:animate-bounce"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  )
}

const conversationContext = (messages: readonly PanelMessage[]) =>
  messages
    .filter((message) => message.role === 'user')
    .slice(-CONTEXT_TURNS)
    .map((message) => `- ${message.content}`)
    .join('\n')

export function ChatPanel({ open, onClose, closeLabel, locale, privacyHref }: Readonly<ChatPanelProps>) {
  const strings = chatStrings(locale)
  const { messages, streaming, error, limitReached, send } = useChat(locale)
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const last = messages.at(-1)
  const waiting = streaming && last?.role === 'assistant' && !last.content

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [messages, error])

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void send(draft)
    setDraft('')
  }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') onClose()
  }

  const errorText = error === 'limit' ? strings.limitReached : error === 'rate_limited' ? strings.rateLimited : strings.error
  const blocked = limitReached || error === 'limit'

  return (
    <section
      id="ai-chat"
      role="dialog"
      aria-labelledby="ai-chat-title"
      hidden={!open}
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-60 flex flex-col overflow-hidden bg-white shadow-2xl motion-safe:animate-message-in sm:inset-auto sm:right-7 sm:bottom-24 sm:h-[min(38rem,calc(100dvh-8rem))] sm:w-96 sm:rounded-2xl sm:border sm:border-dark/10 md:right-8"
    >
      <header className="flex items-center gap-3 bg-dark px-4 py-3 text-white">
        <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-light text-dark">
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p id="ai-chat-title" className="font-display font-bold">
            {strings.title}
          </p>
          <p className="truncate text-xs text-white/70">{strings.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="rounded-full p-2 text-white/80 hover:text-teal-light focus-visible:outline-2 focus-visible:outline-teal-light"
        >
          <X aria-hidden className="h-5 w-5" />
        </button>
      </header>

      <div ref={logRef} role="log" aria-live="polite" className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
        <Bubble role="assistant">{strings.greeting}</Bubble>
        {messages.length === 0 ? (
          <ul aria-label={strings.suggestionsLabel} className="flex flex-wrap gap-2">
            {strings.suggestions.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => void send(suggestion)}
                  className="rounded-full border border-dark/15 px-3 py-1.5 text-left text-xs font-semibold text-dark transition-colors hover:border-teal-light hover:bg-teal-light/10 focus-visible:outline-2 focus-visible:outline-teal-light"
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {messages.map((message) => (
          <div key={message.id} className="flex flex-col gap-3">
            {message.content ? <Bubble role={message.role}>{plainText(message.content)}</Bubble> : null}
            {message.action === 'andrea' ? <AndreaCard strings={strings.andrea} summary={message.summary} /> : null}
            {message.action === 'demo' ? <DemoCard strings={strings.demo} href={localePath(locale, '/demo')} /> : null}
            {message.action === 'booking' ? (
              <ChatBooking
                strings={strings.booking}
                locale={locale}
                privacyHref={privacyHref}
                context={conversationContext(messages)}
              />
            ) : null}
          </div>
        ))}
        {waiting ? <TypingDots label={strings.typing} /> : null}
        {error ? (
          <div className="flex flex-col gap-3">
            <p role="alert" className="text-sm text-dark/70">
              {errorText}
            </p>
            {error === 'rate_limited' ? null : <AndreaCard strings={strings.andrea} />}
          </div>
        ) : null}
      </div>

      <form onSubmit={submit} className="border-t border-dark/10 p-3">
        <div className="flex items-center gap-2">
          <label htmlFor="ai-chat-input" className="sr-only">
            {strings.inputLabel}
          </label>
          <input
            ref={inputRef}
            id="ai-chat-input"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={MAX_MESSAGE_CHARS}
            placeholder={strings.inputPlaceholder}
            disabled={blocked}
            autoComplete="off"
            className="h-11 min-w-0 flex-1 rounded-full border border-dark/15 px-4 text-base text-dark placeholder:text-dark/60 focus:border-teal-light focus:ring-2 focus:ring-teal-light/20 focus:outline-none disabled:opacity-60 sm:text-sm"
          />
          <button
            type="submit"
            aria-label={strings.send}
            disabled={blocked || streaming || !draft.trim()}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-light text-dark transition-colors hover:bg-dark hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-light disabled:opacity-50"
          >
            <Send aria-hidden className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-center text-[11px] text-dark/70">
          {strings.disclaimer}{' '}
          <Link href={privacyHref} className="underline hover:text-dark">
            {strings.privacyLink}
          </Link>
        </p>
      </form>
    </section>
  )
}
