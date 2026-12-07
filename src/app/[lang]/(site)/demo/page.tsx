import { ShieldCheck } from 'lucide-react'
import type { Metadata } from 'next'
import { PageTransition } from '@/components/animations/PageTransition'
import { AndreaButton } from '@/components/chat/ChatCtas'
import { DemoExperience } from '@/components/demo/DemoExperience'
import { Container } from '@/components/ui/Container'
import { LEGAL_DOCUMENTS } from '@/lib/constants/legal'
import { buildWhatsAppLink } from '@/lib/constants/site'
import { localePath } from '@/lib/format'
import { getDictionary, getLocale } from '@/lib/i18n/dictionaries'
import { buildPageMetadata, samePath } from '@/lib/seo/metadata'

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary()
  const locale = await getLocale()

  return buildPageMetadata({
    locale,
    paths: samePath('/demo'),
    title: dict.metadata.demo.title,
    description: dict.metadata.demo.description,
    robots: { index: false, follow: true },
  })
}

export default async function DemoPage() {
  const dict = await getDictionary()
  const locale = await getLocale()
  const { demo } = dict

  return (
    <PageTransition>
      <section className="bg-dark text-white">
        <Container className="pt-28 pb-14 sm:pt-36 sm:pb-16">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-teal-light uppercase">{demo.hero.eyebrow}</p>
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">{demo.hero.title}</h1>
            <p className="max-w-xl text-lg leading-relaxed text-white/70">{demo.hero.subheading}</p>
            <p className="inline-flex items-center gap-2 text-sm text-white/70">
              <ShieldCheck aria-hidden className="h-4 w-4 shrink-0 text-teal-light" />
              {demo.hero.note}
            </p>
          </div>
        </Container>
      </section>
      <section className="bg-teal-light/5 py-14 sm:py-20">
        <Container>
          <DemoExperience strings={demo} locale={locale} privacyHref={localePath(locale, LEGAL_DOCUMENTS.privacy)} />
          <div className="mt-14 flex flex-col items-center gap-5 text-center">
            <p className="font-display text-xl font-bold">{demo.cta.text}</p>
            <AndreaButton href={buildWhatsAppLink(demo.cta.message)} placement="demo_page" variant="solid">
              {demo.cta.button}
            </AndreaButton>
          </div>
        </Container>
      </section>
    </PageTransition>
  )
}
