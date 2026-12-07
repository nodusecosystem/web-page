'use client'

import { useState } from 'react'
import { DemoChat, type DemoBot } from '@/components/demo/DemoChat'
import { isDemoId, type DemoId } from '@/lib/chat/demos/data'
import type { Dictionary } from '@/lib/i18n/dictionaries'

type DemoExperienceProps = {
  strings: Dictionary['demo']
  locale: string
  privacyHref: string
}

const hasDemoId = (bot: DemoBot): bot is DemoBot & { id: DemoId } => isDemoId(bot.id)

/** Primero se elige el tipo de bot; después se chatea con él. */
export function DemoExperience({ strings, locale, privacyHref }: Readonly<DemoExperienceProps>) {
  const bots = strings.bots.filter(hasDemoId)
  const [selected, setSelected] = useState<DemoId | null>(null)
  const bot = bots.find((entry) => entry.id === selected)

  if (bot) {
    return (
      <DemoChat
        key={bot.id}
        bot={bot}
        strings={strings}
        locale={locale}
        privacyHref={privacyHref}
        onChange={() => setSelected(null)}
      />
    )
  }

  return (
    <div>
      <h2 className="text-center font-display text-2xl font-bold tracking-tight sm:text-3xl">{strings.pickerHeading}</h2>
      <ul className="mt-8 grid gap-4 md:grid-cols-3">
        {bots.map((entry) => (
          <li key={entry.id}>
            <button
              type="button"
              onClick={() => setSelected(entry.id)}
              className="group flex h-full w-full flex-col items-start gap-3 rounded-2xl border border-dark/10 bg-white p-6 text-left shadow-sm transition-[border-color,translate] duration-200 hover:-translate-y-0.5 hover:border-teal-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-light"
            >
              <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-light/20 text-2xl">
                {entry.emoji}
              </span>
              <span className="font-display text-lg font-bold">{entry.name}</span>
              <span className="text-xs font-semibold text-dark/70">{entry.business}</span>
              <span className="text-sm leading-relaxed text-dark/70">{entry.description}</span>
              <span className="mt-auto rounded-full bg-teal-light px-4 py-1.5 text-sm font-semibold text-dark group-hover:bg-dark group-hover:text-white">
                {strings.pick}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
