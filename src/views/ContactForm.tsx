'use client'

import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import Link from 'next/link'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'
import { ScrollReveal } from '@/components/animations/ScrollReveal'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Container } from '@/components/ui/Container'
import { GlowCursor } from '@/components/ui/GlowCursor'
import { Input } from '@/components/ui/Input'
import { Section } from '@/components/ui/Section'
import { Textarea } from '@/components/ui/Textarea'
import { WhatsAppIcon } from '@/components/ui/social-icons'
import { bookCall } from '@/lib/booking-actions'
import { useBookingStore } from '@/lib/booking-store'
import { cn } from '@/lib/cn'
import { EMPTY_CONTACT_FORM } from '@/lib/constants/contact'
import { CONTACT_COUNTRY, CONTACT_EMAIL, CONTACT_PHONE } from '@/lib/constants/site'
import { trackLead } from '@/lib/analytics'
import { sendContactEmail } from '@/lib/emailjs'
import { localePath } from '@/lib/format'
import type { Locale } from '@/lib/i18n/dictionaries'
import type { ContactFormData, ContactFormErrors, FormStatus } from '@/lib/types'
import { validateContactForm, type ValidationMessages } from '@/lib/validation'

const FIELD_CLASSES =
  'h-11 w-full appearance-none rounded-lg border border-dark/15 bg-white px-3.5 text-sm text-dark transition-colors focus:border-teal-light focus:outline-none focus:ring-2 focus:ring-teal-light/20'

type FormFieldStrings = {
  label: string
  placeholder: string
}

type ContactFormStrings = {
  heading: string
  subheading: string
  operation: {
    heading: string
    description: string
  }
  directContact: {
    heading: string
    whatsappLabel: string
  }
  businessHours: { day: string; hours: string }[]
  responsePrefix: string
  fields: {
    name: FormFieldStrings
    email: FormFieldStrings & { hint: string }
    website: FormFieldStrings
    challenge: FormFieldStrings
    message: FormFieldStrings
  }
  challengeOptions: { value: string; label: string }[]
  consent: {
    label: string
    linkLabel: string
  }
  bookingTitle: string
  bookingConnector: string
  reassurance: {
    expert: string
    privacy: string
  }
  messages: ValidationMessages
  submit: string
  sending: string
  sendAnother: string
  successTitle: string
  successDescription: string
  bookedDescription: string
  slotTaken: string
  submitError: string
}

type ContactFormProps = {
  strings: ContactFormStrings
  responseTime: string
  whatsappHref: string
  locale: Locale
  heading?: string
  subheading?: string
}

export function ContactForm({
  strings,
  responseTime,
  whatsappHref,
  locale,
  heading,
  subheading,
}: Readonly<ContactFormProps>) {
  const [formData, setFormData] = useState<ContactFormData>(EMPTY_CONTACT_FORM)
  const [errors, setErrors] = useState<ContactFormErrors>({})
  const [status, setStatus] = useState<FormStatus>('idle')
  const booking = useBookingStore((state) => state.booking)
  const clearBooking = useBookingStore((state) => state.clearBooking)
  // La reunión quedó creada en el CRM (el lead recibe la invitación de Google).
  const [booked, setBooked] = useState(false)
  // La franja se ocupó mientras llenaba el formulario: hay que elegir otra.
  const [slotTaken, setSlotTaken] = useState(false)

  const handleChange =
    (field: Exclude<keyof ContactFormData, 'consent'>) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const { value } = event.target
      setFormData((current) => ({ ...current, [field]: value }))
      if (errors[field]) {
        setErrors((current) => ({ ...current, [field]: undefined }))
      }
    }

  const handleConsentChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { checked } = event.target
    setFormData((current) => ({ ...current, consent: checked }))
    if (errors.consent) {
      setErrors((current) => ({ ...current, consent: undefined }))
    }
  }

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const validationErrors = validateContactForm(formData, strings.messages)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }
    setErrors({})
    setStatus('submitting')

    const challengeLabel =
      strings.challengeOptions.find((option) => option.value === formData.challenge)?.label ?? ''

    // Con hora elegida, primero se agenda en el CRM: si la franja se ocupó, se
    // pide otra; si el CRM no la agenda por otro motivo, sigue por correo.
    let callBooked = false
    if (booking) {
      const outcome = await bookCall({
        start: booking.start,
        name: formData.name,
        email: formData.email,
        website: formData.website,
        challenge: challengeLabel,
        message: formData.message,
        locale,
      }).catch(() => ({ status: 'failed' as const }))
      if (outcome.status === 'taken') {
        clearBooking()
        setSlotTaken(true)
        setStatus('idle')
        document.getElementById('agendar')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
        return
      }
      callBooked = outcome.status === 'booked'
    }

    try {
      await sendContactEmail({
        name: formData.name,
        email: formData.email,
        website: formData.website,
        challenge: challengeLabel,
        message: formData.message,
        bookingDay: booking?.label ?? '',
        bookingTime: booking?.time ?? '',
        locale,
      })
    } catch (error) {
      console.error('EmailJS send failed:', error)
      // Si la llamada ya quedó agendada, el equipo está avisado por el CRM.
      if (!callBooked) {
        setStatus('error')
        return
      }
    }
    setBooked(callBooked)
    if (booking) clearBooking()
    setStatus('success')
    trackLead('form', { booked_call: booking ? 'yes' : 'no' })
  }

  const resetForm = () => {
    setFormData(EMPTY_CONTACT_FORM)
    setErrors({})
    setStatus('idle')
    setBooked(false)
    setSlotTaken(false)
  }

  const isSubmitting = status === 'submitting'

  return (
    <Section id="contacto" className="relative overflow-hidden bg-dark text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-teal-light/20 blur-3xl"
      />
      <GlowCursor>
        <Container className="relative grid gap-14 lg:grid-cols-2 lg:gap-16 lg:[--reveal-cols:2]">
          <ScrollReveal className="flex flex-col items-start gap-6">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {heading ?? strings.heading}
            </h2>
            <p className="max-w-md text-lg leading-relaxed text-white/70">
              {subheading ?? strings.subheading}
            </p>

            <div className="w-full rounded-2xl border border-white/10 bg-white/5 p-5">
              <h3 className="font-display text-base font-bold text-white">
                {strings.operation.heading}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/70">
                {strings.operation.description}
              </p>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold tracking-wider uppercase text-white/90">
                {strings.directContact.heading}
              </h3>
              <ul className="mt-4 flex flex-col gap-4">
                <li>
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="flex items-center gap-3 text-white/80 transition-colors hover:text-teal-light"
                  >
                    <Mail aria-hidden className="h-5 w-5 shrink-0 text-teal-light" />
                    {CONTACT_EMAIL}
                  </a>
                </li>
                <li>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackLead('whatsapp', { placement: 'contact_form' })}
                    className="flex items-center gap-3 text-white/80 transition-colors hover:text-teal-light"
                  >
                    <WhatsAppIcon aria-hidden className="h-5 w-5 shrink-0 text-teal-light" />
                    {strings.directContact.whatsappLabel} · {CONTACT_PHONE}
                  </a>
                </li>
                <li className="flex items-center gap-3 text-white/80">
                  <MapPin aria-hidden className="h-5 w-5 shrink-0 text-teal-light" />
                  {CONTACT_COUNTRY}
                </li>
                <li>
                  <p className="flex items-center gap-3 text-white/80">
                    <Clock aria-hidden className="h-5 w-5 shrink-0 text-teal-light" />
                    <span>
                      {strings.businessHours.map((schedule) => (
                        <span key={schedule.day} className="block">
                          <strong className="font-semibold text-white/90">{schedule.day}:</strong>{' '}
                          {schedule.hours}
                        </span>
                      ))}
                    </span>
                  </p>
                </li>
              </ul>
            </div>

            <p className="rounded-xl bg-white/5 px-4 py-3 text-sm text-white/60">
              {strings.responsePrefix} {responseTime}
            </p>
          </ScrollReveal>

          <ScrollReveal index={1}>
            <Card className="text-dark">
              {status === 'success' ? (
                <div className="flex flex-col items-center gap-4 py-12 text-center">
                  <CheckCircle2 aria-hidden className="h-14 w-14 text-teal-light" />
                  <h3 className="font-display text-2xl font-bold">{strings.successTitle}</h3>
                  <p className="max-w-md text-dark/60">
                    {booked ? strings.bookedDescription : strings.successDescription}
                  </p>
                  <Button type="button" variant="ghost" onClick={resetForm}>
                    {strings.sendAnother}
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                  {booking ? (
                    <p className="flex items-center gap-2.5 rounded-xl border border-teal-light/50 bg-teal-light/20 px-4 py-3 text-sm text-dark">
                      <CalendarCheck aria-hidden className="h-4 w-4 shrink-0 text-dark" />
                      <span>
                        <strong className="font-semibold">{strings.bookingTitle}:</strong>{' '}
                        {`${booking.label} ${strings.bookingConnector} ${booking.time}`}
                      </span>
                    </p>
                  ) : null}
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Input
                      id="name"
                      label={strings.fields.name.label}
                      placeholder={strings.fields.name.placeholder}
                      autoComplete="name"
                      value={formData.name}
                      onChange={handleChange('name')}
                      error={errors.name}
                    />
                    <Input
                      id="email"
                      label={strings.fields.email.label}
                      type="email"
                      placeholder={strings.fields.email.placeholder}
                      hint={strings.fields.email.hint}
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleChange('email')}
                      error={errors.email}
                    />
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Input
                      id="website"
                      label={strings.fields.website.label}
                      placeholder={strings.fields.website.placeholder}
                      autoComplete="url"
                      value={formData.website}
                      onChange={handleChange('website')}
                    />
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="challenge" className="text-sm font-semibold text-dark">
                        {strings.fields.challenge.label}
                      </label>
                      <div className="relative">
                        <select
                          id="challenge"
                          value={formData.challenge}
                          onChange={handleChange('challenge')}
                          className={FIELD_CLASSES}
                        >
                          <option value="">{strings.fields.challenge.placeholder}</option>
                          {strings.challengeOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          aria-hidden
                          className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-dark/40"
                        />
                      </div>
                    </div>
                  </div>
                  <Textarea
                    id="message"
                    label={strings.fields.message.label}
                    placeholder={strings.fields.message.placeholder}
                    value={formData.message}
                    onChange={handleChange('message')}
                    error={errors.message}
                  />
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-start gap-2.5">
                      <input
                        id="consent"
                        type="checkbox"
                        checked={formData.consent}
                        onChange={handleConsentChange}
                        aria-invalid={errors.consent ? true : undefined}
                        aria-describedby={errors.consent ? 'consent-error' : undefined}
                        className={cn(
                          'mt-0.5 h-4 w-4 shrink-0 rounded accent-teal-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-light',
                          errors.consent && 'outline outline-red-500',
                        )}
                      />
                      <label htmlFor="consent" className="text-sm leading-relaxed text-dark/70">
                        {strings.consent.label}{' '}
                        <Link
                          href={localePath(locale, '/politica-de-privacidad')}
                          className="font-semibold text-dark underline decoration-teal-light underline-offset-2 hover:text-teal-light"
                        >
                          {strings.consent.linkLabel}
                        </Link>
                        .
                      </label>
                    </div>
                    {errors.consent ? (
                      <p id="consent-error" role="alert" className="text-sm text-red-600">
                        {errors.consent}
                      </p>
                    ) : null}
                  </div>
                  {slotTaken && !booking ? (
                    <p role="alert" className="flex items-center gap-2 text-sm text-red-600">
                      <AlertCircle aria-hidden className="h-4 w-4 shrink-0" />
                      {strings.slotTaken}
                    </p>
                  ) : null}
                  {status === 'error' ? (
                    <p role="alert" className="flex items-center gap-2 text-sm text-red-600">
                      <AlertCircle aria-hidden className="h-4 w-4 shrink-0" />
                      {strings.submitError}
                    </p>
                  ) : null}
                  <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
                        {strings.sending}
                      </>
                    ) : (
                      <>
                        <Send aria-hidden className="h-4 w-4" />
                        {strings.submit}
                      </>
                    )}
                  </Button>
                  <ul className="flex flex-col gap-2.5 border-t border-dark/10 pt-4">
                    <li className="flex items-start gap-2.5 text-xs leading-relaxed text-dark/70">
                      <UserCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-teal-light" />
                      {strings.reassurance.expert}
                    </li>
                    <li className="flex items-start gap-2.5 text-xs leading-relaxed text-dark/70">
                      <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-teal-light" />
                      {strings.reassurance.privacy}
                    </li>
                  </ul>
                </form>
              )}
            </Card>
          </ScrollReveal>
        </Container>
      </GlowCursor>
    </Section>
  )
}
