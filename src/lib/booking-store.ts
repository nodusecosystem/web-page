'use client'

import { create } from 'zustand'

export type Booking = {
  /** Inicio de la franja (ISO, UTC). */
  start: string
  /** Día legible en hora de Colombia (p. ej. «30 de noviembre»). */
  label: string
  /** Hora en Colombia (p. ej. «09:00»). */
  time: string
}

type BookingState = {
  booking: Booking | null
  setBooking: (booking: Booking) => void
  clearBooking: () => void
}

export const useBookingStore = create<BookingState>((set) => ({
  booking: null,
  setBooking: (booking) => set({ booking }),
  clearBooking: () => set({ booking: null }),
}))
