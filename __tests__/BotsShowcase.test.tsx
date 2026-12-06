import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatDemo } from '@/components/ui/ChatDemo'
import { useChatStore } from '@/lib/chat/chat-store'
import { buildWhatsAppLink, WHATSAPP_NUMBER } from '@/lib/constants/site'
import esDict from '@/lib/i18n/es.json'
import { BotsShowcase } from '@/views/BotsShowcase'

const copy = esDict.botsShowcase
const labels = { online: copy.online, typing: copy.typing, replayLabel: copy.replayLabel }
const [margarita] = copy.items

let enterViewport: () => void = () => undefined

class ViewportObserver {
  constructor(callback: IntersectionObserverCallback) {
    enterViewport = () =>
      callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver)
  }
  observe = (): void => undefined
  disconnect = (): void => undefined
}

describe('BotsShowcase', () => {
  it('presents the three bots as sample conversations', () => {
    render(<BotsShowcase copy={copy} placement="home_bots" />)

    expect(screen.getByRole('heading', { level: 2, name: copy.heading })).toBeInTheDocument()
    expect(screen.getAllByText(copy.exampleLabel)).toHaveLength(3)
    for (const bot of copy.items) {
      expect(screen.getByText(bot.name)).toBeInTheDocument()
    }
  })

  it('links to Andrea on WhatsApp and opens the AI chat', () => {
    render(<BotsShowcase copy={copy} placement="home_bots" />)

    const andrea = screen.getByRole('link', { name: copy.ctaAndrea })
    expect(andrea).toHaveAttribute('href', buildWhatsAppLink(copy.andreaMessage))
    expect(andrea.getAttribute('href')).toContain(`wa.me/${WHATSAPP_NUMBER}`)
    expect(andrea).toHaveAttribute('target', '_blank')

    useChatStore.setState({ open: false })
    fireEvent.click(screen.getByRole('button', { name: copy.ctaChat }))
    expect(useChatStore.getState().open).toBe(true)
  })
})

describe('ChatDemo', () => {
  const original = globalThis.IntersectionObserver
  beforeEach(() => {
    vi.useFakeTimers()
    globalThis.IntersectionObserver = ViewportObserver as unknown as typeof IntersectionObserver
  })
  afterEach(() => {
    vi.useRealTimers()
    globalThis.IntersectionObserver = original
  })

  it('types the conversation message by message once it enters the viewport', () => {
    render(<ChatDemo name={margarita.name} business={margarita.business} messages={margarita.messages} labels={labels} />)
    const [first, second] = margarita.messages

    expect(screen.queryByText(first.text)).not.toBeInTheDocument()

    act(() => enterViewport())
    act(() => {
      vi.advanceTimersByTime(900)
    })
    expect(screen.getByText(first.text)).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(10)
    })
    expect(screen.getByTestId('chat-demo-typing')).toBeInTheDocument()
    expect(screen.getByText(`${margarita.business} · ${copy.typing}`)).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1400)
    })
    expect(screen.getByText(second.text)).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(20_000)
    })
    for (const message of margarita.messages) {
      expect(screen.getByText(message.text)).toBeInTheDocument()
    }
    expect(screen.getByRole('button', { name: `Repetir la conversación de ${margarita.name}` })).toBeVisible()
  })
})
