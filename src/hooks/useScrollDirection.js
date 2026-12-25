import { useEffect, useState } from 'react'

// Следит за прокруткой страницы: прокручена ли она и в какую сторону листают.
// Нижнее меню на телефоне прячется при прокрутке вниз и возвращается при прокрутке вверх.
// Состояние дублируется в <html data-dock="hidden|shown">, чтобы плавающие кнопки сдвигались вместе с меню.
export function useScrollDirection() {
  const [state, setState] = useState({ scrolled: false, dockHidden: false })

  useEffect(() => {
    let lastY = window.scrollY
    let frame = 0
    const update = () => {
      frame = 0
      const y = window.scrollY
      const delta = y - lastY
      const nearBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 40
      setState((current) => {
        let dockHidden = current.dockHidden
        if (y < 80 || nearBottom) dockHidden = false
        else if (delta > 6) dockHidden = true
        else if (delta < -6) dockHidden = false
        const scrolled = y > 8
        return dockHidden === current.dockHidden && scrolled === current.scrolled ? current : { scrolled, dockHidden }
      })
      if (Math.abs(delta) > 6) lastY = y
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.dock = state.dockHidden ? 'hidden' : 'shown'
  }, [state.dockHidden])

  return state
}
