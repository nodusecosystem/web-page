'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import { usePrefersReducedMotion } from '@/lib/use-reduced-motion'

export type DemoSender = 'user' | 'bot'

const USER_DELAY_MS = 900
const TYPING_MS = 1400
const START_THRESHOLD = 0.4

const noopSubscribe = () => () => {}
/** `false` en SSR y durante la hidratación; `true` después, ya en el navegador. */
const useHydrated = () => useSyncExternalStore(noopSubscribe, () => true, () => false)

type Playback = {
  /** Mensajes visibles (en SSR, todos: el contenido llega completo en el HTML). */
  visible: number
  typing: boolean
  done: boolean
  replay: () => void
}

/**
 * Reproduce una conversación de ejemplo mensaje a mensaje cuando el contenedor
 * entra en pantalla. Con movimiento reducido se muestra completa y quieta.
 */
export function useChatPlayback(
  senders: readonly DemoSender[],
  target: RefObject<HTMLElement | null>,
): Playback {
  const total = senders.length
  const reduceMotion = usePrefersReducedMotion()
  const hydrated = useHydrated()
  const [progress, setProgress] = useState(0)
  const [typing, setTyping] = useState(false)
  const timers = useRef<number[]>([])

  const clearTimers = () => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current = []
  }

  const play = useCallback(() => {
    clearTimers()
    setProgress(0)
    setTyping(false)
    let elapsed = 0
    senders.forEach((sender, index) => {
      if (sender === 'bot') {
        timers.current.push(window.setTimeout(() => setTyping(true), elapsed))
        elapsed += TYPING_MS
      } else {
        elapsed += USER_DELAY_MS
      }
      timers.current.push(
        window.setTimeout(() => {
          setTyping(false)
          setProgress(index + 1)
        }, elapsed),
      )
    })
  }, [senders])

  useEffect(() => {
    const node = target.current
    if (reduceMotion || !node) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        play()
      },
      { threshold: START_THRESHOLD },
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      clearTimers()
    }
  }, [play, reduceMotion, target])

  const still = reduceMotion || !hydrated
  const visible = still ? total : progress

  return {
    visible,
    typing: !still && typing,
    done: visible === total,
    replay: play,
  }
}
