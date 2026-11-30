import { ScrollReveal } from '@/components/animations/ScrollReveal'
import { JsonLd } from '@/components/seo/JsonLd'
import { Container } from '@/components/ui/Container'
import { Section } from '@/components/ui/Section'
import { format } from '@/lib/format'
import { getDictionary, getLocale } from '@/lib/i18n/dictionaries'
import type { LegalDocumentKey } from '@/lib/constants/legal'
import { fillLegalText, formatLegalDate, type LegalBlock, type LegalSection } from '@/lib/legal'
import { legalPageSchema } from '@/lib/schema'

type LegalPageProps = {
  documentKey: LegalDocumentKey
}

function LegalBlockContent({ block }: Readonly<{ block: LegalBlock }>) {
  if (typeof block === 'string') {
    return <p className="text-base leading-relaxed text-dark/70">{fillLegalText(block)}</p>
  }

  return (
    <ul className="flex list-disc flex-col gap-2 pl-5 text-base leading-relaxed text-dark/70 marker:text-teal-light">
      {block.items.map((item) => (
        <li key={item}>{fillLegalText(item)}</li>
      ))}
    </ul>
  )
}

export async function LegalPage({ documentKey }: Readonly<LegalPageProps>) {
  const dict = await getDictionary()
  const locale = await getLocale()
  const legalDocument = dict.legal[documentKey]
  const sections: readonly LegalSection[] = legalDocument.sections

  return (
    <Section className="bg-teal-light/5 pt-32 sm:pt-40">
      <Container className="max-w-3xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-dark sm:text-4xl">
          {legalDocument.title}
        </h1>
        <p className="mt-3 text-sm text-dark/70">
          {format(legalDocument.lastUpdated, { date: formatLegalDate(locale) })}
        </p>

        <div className="mt-10 flex flex-col gap-10">
          {sections.map((section) => (
            <ScrollReveal key={section.heading}>
              <article className="flex flex-col gap-3">
                <h2 className="font-display text-xl font-bold text-dark">{section.heading}</h2>
                {section.blocks.map((block) => (
                  <LegalBlockContent
                    key={typeof block === 'string' ? block : block.items.join('|')}
                    block={block}
                  />
                ))}
              </article>
            </ScrollReveal>
          ))}
        </div>
      </Container>
      <JsonLd data={legalPageSchema(dict, locale, documentKey)} />
    </Section>
  )
}
