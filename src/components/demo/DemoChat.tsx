'use client'

import { ArrowLeft, Send } from 'lucide-react'
import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { ChatBooking } from '@/components/chat/ChatBooking'
import { chatStrings } from '@/components/chat/strings'
import { DemoCardView } from '@/components/demo/DemoCards'
import type { DemoId } from '@/lib/chat/demos/data'
import { plainText } from '@/lib/chat/plain-text'
import { MAX_MESSAGE_CHARS } from '@/lib/chat/protocol'
import { useChat } from '@/lib/chat/use-chat'
import { cn } from '@/lib/cn'
import type { Dictionary } from '@/lib/i18n/dictionaries'

type DemoStrings = Dictionary['demo']
export type DemoBot = DemoStrings['bots'][number]

type DemoChatProps = {
  bot: DemoBot & { id: DemoId }
  strings: DemoStrings
  locale: string
  privacyHref: string
  onChange: () => void
}

function Bubble({ mine, children }: Readonly<{ mine: boolean; children: React.ReactNode }>) {
  return (
    <p
      className={cn(
        'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line text-dark',
        mine ? 'self-end rounded-br-sm bg-teal-light' : 'self-start rounded-bl-sm border border-dark/10 bg-white',
      )}
    >
      {children}
    </p>
  )
}

/** Chat de demo con aspecto de WhatsApp: el bot responde con texto y tarjetas. */
export function DemoChat({ bot, strings, locale, privacyHref, onChange }: Readonly<DemoChatProps>) {
  const { messages, streaming, error, limitReached, send } = useChat(locale, bot.id)
  const [draft, setDraft] = useState('')
  const logRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const last = messages.at(-1)
  const typing = streaming && last?.role === 'assistant' && !last.content && !last.cards?.length
  const blocked = limitReached || error === 'limit'
  const errorText = error === 'limit' ? strings.chat.limitReached : error === 'rate_limited' ? strings.chat.rateLimited : strings.chat.error

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [messages, error])

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void send(draft)
    setDraft('')
  }

  return (
    <section
      aria-label={`${bot.botName} · ${bot.business}`}
      className="mx-auto flex h-[min(44rem,calc(100dvh-7rem))] w-full max-w-md flex-col overflow-hidden rounded-[2rem] bg-dark p-2 shadow-xl"
    >
      <header className="flex items-center gap-3 px-3 py-3 text-white">
        <button
          type="button"
          onClick={onChange}
          aria-label={strings.chat.change}
          className="rounded-full p-1.5 text-white/80 hover:text-teal-light focus-visible:outline-2 focus-visible:outline-teal-light"
        >
          <ArrowLeft aria-hidden className="h-5 w-5" />
        </button>
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-light text-xl">
          {bot.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display font-bold">{bot.botName}</p>
          <p className="truncate text-xs text-white/70">
            {bot.business} · {streaming ? strings.chat.typing : strings.chat.online}
          </p>
        </div>
      </header>

      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        className="flex flex-1 flex-col gap-2.5 overflow-y-auto rounded-t-[1.5rem] bg-teal-light/15 p-4"
      >
        <Bubble mine={false}>{bot.greeting}</Bubble>
        {messages.length === 0 ? (
          <ul aria-label={strings.chat.suggestionsLabel} className="flex flex-wrap gap-2">
            {bot.suggestions.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => void send(suggestion)}
                  className="rounded-full border border-dark/15 bg-white px-3 py-1.5 text-left text-xs font-semibold text-dark hover:border-teal-light focus-visible:outline-2 focus-visible:outline-teal-light"
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {messages.map((message) => (
          <div key={message.id} className="flex flex-col gap-2.5">
            {message.content ? <Bubble mine={message.role === 'user'}>{plainText(message.content)}</Bubble> : null}
            {message.cards?.map((card, index) => (
              <DemoCardView
                key={`${message.id}-${index}`}
                card={card}
                strings={strings.cards}
                locale={locale}
                disabled={streaming || blocked}
                onPick={(text) => void send(text)}
              />
            ))}
            {message.action === 'booking' ? (
              <ChatBooking
                strings={chatStrings(locale).booking}
                locale={locale}
                privacyHref={privacyHref}
                context={`Demo de bot (${bot.name}): ${message.cards?.find((card) => card.kind === 'lead')?.summary ?? ''}`}
                placement="demo"
              />
            ) : null}
          </div>
        ))}
        {typing ? (
          <p role="status" aria-label={strings.chat.typing} className="flex w-fit gap-1 self-start rounded-2xl border border-dark/10 bg-white px-4 py-3">
            {[0, 150, 300].map((delay) => (
              <span
                key={delay}
                aria-hidden
                className="h-1.5 w-1.5 rounded-full bg-dark/60 motion-safe:animate-bounce"
                style={{ animationDelay: `${delay}ms` }}
              />
            ))}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="self-center rounded-xl bg-white px-3 py-2 text-center text-xs text-dark/80">
            {errorText}
          </p>
        ) : null}
      </div>

      <form onSubmit={submit} className="flex items-center gap-2 rounded-b-[1.5rem] bg-white p-2.5">
        <label htmlFor="demo-input" className="sr-only">
          {strings.chat.inputLabel}
        </label>
        <input
          ref={inputRef}
          id="demo-input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={MAX_MESSAGE_CHARS}
          placeholder={strings.chat.inputPlaceholder}
          disabled={blocked}
          autoComplete="off"
          className="h-11 min-w-0 flex-1 rounded-full border border-dark/15 px-4 text-base text-dark placeholder:text-dark/60 focus:border-teal-light focus:ring-2 focus:ring-teal-light/20 focus:outline-none disabled:opacity-60 sm:text-sm"
        />
        <button
          type="submit"
          aria-label={strings.chat.send}
          disabled={blocked || streaming || !draft.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-light text-dark transition-colors hover:bg-dark hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-light disabled:opacity-50"
        >
          <Send aria-hidden className="h-4 w-4" />
        </button>
      </form>
    </section>
  )
}
