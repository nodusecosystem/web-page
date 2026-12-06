import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatLauncher } from '@/components/chat/ChatLauncher'
import { useChatStore } from '@/lib/chat/chat-store'
import esDict from '@/lib/i18n/es.json'

vi.mock('@/components/chat/ChatPanel', () => ({
  ChatPanel: ({ open }: { open: boolean }) => <div data-testid="chat-panel" hidden={!open} />,
}))

const strings = esDict.chat

function renderLauncher() {
  return render(<ChatLauncher strings={strings} locale="es" privacyHref="/es/politica-de-privacidad" />)
}

describe('ChatLauncher', () => {
  beforeEach(() => {
    useChatStore.setState({ open: false })
  })

  it('does not load the chat panel until it is opened', () => {
    renderLauncher()
    expect(screen.queryByTestId('chat-panel')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: strings.launcherLabel })).toHaveAttribute('aria-expanded', 'false')
  })

  it('opens and closes the chat', async () => {
    renderLauncher()
    fireEvent.click(screen.getByRole('button', { name: strings.launcherLabel }))

    expect(await screen.findByTestId('chat-panel')).toBeVisible()
    const toggle = screen.getByRole('button', { name: strings.closeLabel })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    fireEvent.click(toggle)
    expect(useChatStore.getState().open).toBe(false)
    expect(screen.getByTestId('chat-panel')).not.toBeVisible()
  })

  it('opens when another part of the page asks for the chat', async () => {
    renderLauncher()
    useChatStore.getState().openChat()
    expect(await screen.findByTestId('chat-panel')).toBeVisible()
  })
})
