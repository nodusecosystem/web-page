import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import esDict from '@/lib/i18n/es.json'
import { CONTACT_EMAIL } from '@/lib/constants/site'
import { LEGAL_DOCUMENT_KEYS } from '@/lib/constants/legal'
import { fillLegalText, type LegalSection } from '@/lib/legal'
import { LegalPage } from '@/views/LegalPage'

vi.mock('next/root-params', () => ({
  lang: () => Promise.resolve('es'),
}))

describe('LegalPage', () => {
  it.each(LEGAL_DOCUMENT_KEYS)('renders the %s document with all its blocks', async (documentKey) => {
    const { container } = render(await LegalPage({ documentKey }))
    const legalDocument = esDict.legal[documentKey]
    const sections: readonly LegalSection[] = legalDocument.sections

    expect(screen.getByRole('heading', { level: 1, name: legalDocument.title })).toBeInTheDocument()
    expect(screen.getByText('Última actualización: 30 de noviembre de 2026')).toBeInTheDocument()

    for (const section of sections) {
      expect(screen.getByRole('heading', { level: 2, name: section.heading })).toBeInTheDocument()
      for (const block of section.blocks) {
        const texts = typeof block === 'string' ? [block] : block.items
        for (const text of texts) {
          expect(screen.getByText(fillLegalText(text))).toBeInTheDocument()
        }
      }
    }

    expect(container.textContent).not.toMatch(/\{\w+\}/)
    expect(container.querySelector('script[type="application/ld+json"]')).not.toBeNull()
  })

  it('fills the placeholders from the site constants', () => {
    expect(fillLegalText('{email} · {gaCookie}')).toBe(`${CONTACT_EMAIL} · _ga_KHHHJZD9LB`)
  })
})
