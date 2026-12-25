import { useEffect, useEffectEvent, useState } from 'react'

// Адрес страницы (window.location.pathname) и переход без перезагрузки.
// onPopState вызывается, когда пользователь нажал «назад/вперёд» в браузере.
export function usePathname({ onPopState } = {}) {
  const [pathname, setPathname] = useState(() => window.location.pathname)
  const handlePopState = useEffectEvent(() => {
    setPathname(window.location.pathname)
    onPopState?.(window.location.pathname)
  })

  useEffect(() => {
    const listener = () => handlePopState()
    window.addEventListener('popstate', listener)
    return () => window.removeEventListener('popstate', listener)
  }, [])

  function goTo(path) {
    if (window.location.pathname !== path) window.history.pushState(null, '', path)
    setPathname(path)
    window.scrollTo(0, 0)
  }

  return { pathname, goTo }
}
