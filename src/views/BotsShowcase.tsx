import { ScrollReveal } from '@/components/animations/ScrollReveal'
import { ArrowRight } from 'lucide-react'
import { AndreaButton } from '@/components/chat/ChatCtas'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ChatDemo } from '@/components/ui/ChatDemo'
import { Container } from '@/components/ui/Container'
import { Section } from '@/components/ui/Section'
import { buildWhatsAppLink } from '@/lib/constants/site'
import type { Dictionary } from '@/lib/i18n/dictionaries'

type BotsShowcaseProps = {
  copy: Dictionary['botsShowcase']
  /** Ruta de la página de demos (no está en el menú: solo se llega desde aquí y desde el chat). */
  demoHref: string
  /** Origen del clic a WhatsApp en la analítica. */
  placement: string
}

/** Vitrina de los bots de WhatsApp construidos para clientes, con conversaciones de ejemplo. */
export function BotsShowcase({ copy, demoHref, placement }: Readonly<BotsShowcaseProps>) {
  const labels = { online: copy.online, typing: copy.typing, replayLabel: copy.replayLabel }

  return (
    <Section id="bots" className="bg-teal-light/5">
      <Container>
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{copy.heading}</h2>
          <p className="mt-4 text-lg text-dark/70">{copy.subheading}</p>
        </ScrollReveal>

        <div className="mt-12 grid gap-10 md:grid-cols-2 md:[--reveal-cols:2] lg:grid-cols-3 lg:[--reveal-cols:3]">
          {copy.items.map((bot, index) => (
            <ScrollReveal key={bot.id} index={index} className="flex flex-col items-center gap-4">
              <Badge>{copy.exampleLabel}</Badge>
              <ChatDemo name={bot.name} business={bot.business} messages={bot.messages} labels={labels} />
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal className="mt-14 flex flex-col items-center gap-6 text-center">
          <p className="font-display text-xl font-bold">{copy.ctaText}</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Button href={demoHref} size="lg">
              {copy.ctaDemo}
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Button>
            <AndreaButton href={buildWhatsAppLink(copy.andreaMessage)} placement={placement}>
              {copy.ctaAndrea}
            </AndreaButton>
          </div>
        </ScrollReveal>
      </Container>
    </Section>
  )
}
