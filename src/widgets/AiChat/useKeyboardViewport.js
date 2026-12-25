import { useEffect } from 'react'

// На телефоне при открытой клавиатуре видимая часть экрана уменьшается.
// Записываем её высоту в CSS-переменную --chat-vh, чтобы окно чата и поле ввода
// всегда были над клавиатурой (особенно важно на iPhone).
export function useKeyboardViewport(active) {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!active || !viewport) return undefined
    const root = document.documentElement
    const update = () => {
      root.style.setProperty('--chat-vh', `${viewport.height}px`)
      root.style.setProperty('--chat-top', `${viewport.offsetTop}px`)
    }
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      root.style.removeProperty('--chat-vh')
      root.style.removeProperty('--chat-top')
    }
  }, [active])
}
