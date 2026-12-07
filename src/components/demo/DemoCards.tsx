'use client'

import { CalendarCheck, CalendarDays, Package, Receipt, Truck, UserRoundCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import type { DemoCard } from '@/lib/chat/demos/cards'
import { cn } from '@/lib/cn'
import { format } from '@/lib/format'
import type { Dictionary } from '@/lib/i18n/dictionaries'

export type DemoCardStrings = Dictionary['demo']['cards']

type CardProps = {
  card: DemoCard
  strings: DemoCardStrings
  locale: string
  disabled: boolean
  onPick: (text: string) => void
}

const money = (locale: string, value: number) =>
  new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value)

function Frame({ icon, title, children, tone = 'light' }: Readonly<{ icon: ReactNode; title?: string; children: ReactNode; tone?: 'light' | 'dark' }>) {
  return (
    <div
      className={cn(
        'w-full max-w-[92%] self-start rounded-2xl border p-3 text-sm',
        tone === 'dark' ? 'border-dark bg-dark text-white' : 'border-dark/10 bg-white text-dark',
      )}
    >
      {title ? (
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase">
          {icon}
          {title}
        </p>
      ) : null}
      {children}
    </div>
  )
}

function Products({ card, locale, strings }: Readonly<{ card: Extract<DemoCard, { kind: 'products' }>; locale: string; strings: DemoCardStrings }>) {
  return (
    <ul className="flex w-full max-w-[92%] snap-x gap-2 self-start overflow-x-auto pb-1">
      {card.items.map((item) => (
        <li key={item.id} className="w-36 shrink-0 snap-start rounded-2xl border border-dark/10 bg-white p-3 text-dark">
          <span aria-hidden className="flex h-16 items-center justify-center rounded-xl bg-teal-light/15 text-3xl">
            {item.emoji}
          </span>
          <p className="mt-2 text-sm leading-tight font-semibold">{item.name}</p>
          <p className="mt-0.5 text-xs text-dark/70">{item.detail}</p>
          <p className="mt-1 text-sm font-bold">{item.price === 0 ? strings.free : money(locale, item.price)}</p>
        </li>
      ))}
    </ul>
  )
}

function Slots({ card, strings, disabled, onPick }: Readonly<{ card: Extract<DemoCard, { kind: 'slots' }>; strings: DemoCardStrings; disabled: boolean; onPick: (text: string) => void }>) {
  return (
    <Frame icon={<CalendarDays aria-hidden className="h-3.5 w-3.5" />} title={strings.slots}>
      <p className="mb-2 text-xs text-dark/70">{strings.slotsHint}</p>
      <div className="flex flex-col gap-2">
        {card.days.map((day) => (
          <div key={day.label} role="group" aria-label={day.label}>
            <p className="text-xs font-semibold text-dark/70 first-letter:uppercase">{day.label}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {day.slots.map((slot) => (
                <button
                  key={slot.start}
                  type="button"
                  disabled={disabled}
                  onClick={() => onPick(format(strings.pickSlot, { day: day.label, time: slot.time }))}
                  className="rounded-full border border-dark/15 px-2.5 py-1 text-xs font-semibold transition-colors hover:border-teal-light hover:bg-teal-light/15 focus-visible:outline-2 focus-visible:outline-teal-light disabled:opacity-50"
                >
                  {slot.time}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Frame>
  )
}

function Lead({ card, strings }: Readonly<{ card: Extract<DemoCard, { kind: 'lead' }>; strings: DemoCardStrings }>) {
  return (
    <Frame icon={<UserRoundCheck aria-hidden className="h-3.5 w-3.5 text-teal-light" />} title={strings.lead} tone="dark">
      <p className="font-semibold">{card.name}</p>
      {card.contact ? <p className="text-xs text-white/70">{card.contact}</p> : null}
      <p className="mt-2 text-xs">
        <span className="text-white/70">{strings.stage}: </span>
        <span className="rounded-full bg-teal-light px-2 py-0.5 font-semibold text-dark">{card.stage}</span>
      </p>
      <ul className="mt-2 flex flex-wrap gap-1">
        {card.tags.map((tag) => (
          <li key={tag} className="rounded-full border border-white/20 px-2 py-0.5 text-[11px]">
            {tag}
          </li>
        ))}
      </ul>
      {card.summary ? <p className="mt-2 text-xs leading-relaxed text-white/80">{card.summary}</p> : null}
    </Frame>
  )
}

/** Tarjeta que acompaña la respuesta del bot de demo (productos, envío, pedido, horarios, cotización, cita, lead). */
export function DemoCardView({ card, strings, locale, disabled, onPick }: Readonly<CardProps>) {
  switch (card.kind) {
    case 'products':
      return <Products card={card} locale={locale} strings={strings} />
    case 'slots':
      return <Slots card={card} strings={strings} disabled={disabled} onPick={onPick} />
    case 'lead':
      return <Lead card={card} strings={strings} />
    case 'shipping':
      return (
        <Frame icon={<Truck aria-hidden className="h-3.5 w-3.5" />} title={format(strings.shipping, { city: card.city })}>
          <p className="font-bold">{card.cost === 0 ? strings.free : money(locale, card.cost)}</p>
          <p className="text-xs text-dark/70">{card.days}</p>
        </Frame>
      )
    case 'order':
      return (
        <Frame icon={<Receipt aria-hidden className="h-3.5 w-3.5" />} title={strings.order}>
          <ul className="flex flex-col gap-1">
            {card.lines.map((line) => (
              <li key={line.name} className="flex justify-between gap-3 text-xs">
                <span>
                  {line.qty} × {line.name}
                </span>
                <span>{money(locale, line.qty * line.price)}</span>
              </li>
            ))}
            <li className="flex justify-between gap-3 text-xs text-dark/70">
              <span>{strings.shippingLine}</span>
              <span>{card.shipping === 0 ? strings.free : money(locale, card.shipping)}</span>
            </li>
          </ul>
          <p className="mt-2 flex justify-between border-t border-dark/10 pt-2 font-bold">
            <span>{strings.total}</span>
            <span>{money(locale, card.total)}</span>
          </p>
        </Frame>
      )
    case 'quote':
      return (
        <Frame icon={<Package aria-hidden className="h-3.5 w-3.5" />} title={strings.quote}>
          <p className="text-xs text-dark/70">{card.service}</p>
          <p className="mt-1 font-bold">
            {money(locale, card.min)} – {money(locale, card.max)}
          </p>
          <p className="text-xs text-dark/70">{format(strings.weeks, { min: card.weeks[0], max: card.weeks[1] })}</p>
          {card.qualified === null ? null : (
            <p className={cn('mt-2 text-xs font-semibold', card.qualified ? 'text-dark' : 'text-red-700')}>
              {card.qualified ? `✓ ${strings.qualified}` : strings.notQualified}
            </p>
          )}
        </Frame>
      )
    case 'booked':
      return (
        <Frame icon={<CalendarCheck aria-hidden className="h-3.5 w-3.5" />} title={strings.booked}>
          <p className="font-semibold">{card.service}</p>
          <p className="text-xs text-dark/70 first-letter:uppercase">{card.when}</p>
        </Frame>
      )
  }
}
