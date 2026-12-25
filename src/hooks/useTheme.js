import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

const THEME_KEY = 'krtax-theme'
const THEME_COLORS = { light: '#f5f4ef', dark: '#070c0b' }

function initialTheme() {
  const saved = localStorage.getItem(THEME_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

// Светлая / тёмная тема. Выбор хранится в localStorage.
// Смена темы — анимация «круговой заливки» из точки, где нажали кнопку.
export function useTheme() {
  const [theme, setTheme] = useState(initialTheme)

  // Тема ставится и на <html>, чтобы фон страницы, окна и полосы прокрутки тоже перекрашивались.
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme])
  }, [theme])

  // origin — { x, y } точки нажатия (необязательно).
  function toggleTheme(origin) {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    const updateTheme = () => {
      setTheme(nextTheme)
      localStorage.setItem(THEME_KEY, nextTheme)
      document.documentElement.dataset.theme = nextTheme
    }

    const root = document.documentElement
    root.style.setProperty('--vt-x', origin ? `${origin.x}px` : '50%')
    root.style.setProperty('--vt-y', origin ? `${origin.y}px` : '0px')

    if (typeof document.startViewTransition === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(() => flushSync(updateTheme))
      return
    }
    updateTheme()
  }

  return { theme, toggleTheme }
}
