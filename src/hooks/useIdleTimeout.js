import { useEffect, useEffectEvent } from 'react'

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart']

// Вызывает onIdle, если пользователь ничего не делал minutes минут (пока active = true).
// Используется для автоблокировки админ-панели.
export function useIdleTimeout(active, minutes, onIdle) {
  const handleIdle = useEffectEvent(onIdle)

  useEffect(() => {
    if (!active) return undefined
    let timer
    const restart = () => {
      clearTimeout(timer)
      timer = setTimeout(() => handleIdle(), minutes * 60 * 1000)
    }
    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, restart, { passive: true }))
    restart()
    return () => {
      clearTimeout(timer)
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, restart))
    }
  }, [active, minutes])
}
