import { useLayoutEffect, useRef, useState } from 'react'
import Icon from '../../assets/components/svg/Icons.jsx'
import { TAB_META } from '../../app/router/navigation.js'
import styles from './Header.module.scss'
import { t } from '../../shared/i18n/i18n.js'

// Меню разделов с «плавающей» подсветкой активного пункта.
// На компьютере — в шапке, на телефоне — нижняя панель с иконками.
function NavTabs({ tabs, activeTab, onTabChange }) {
  const navRef = useRef(null)
  const [pill, setPill] = useState(null)

  useLayoutEffect(() => {
    const nav = navRef.current
    if (!nav) return undefined
    const measure = () => {
      const active = nav.querySelector('[aria-current="page"]')
      setPill(active ? { left: active.offsetLeft, width: active.offsetWidth, top: active.offsetTop, height: active.offsetHeight } : null)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(nav)
    return () => observer.disconnect()
  }, [activeTab, tabs])

  return (
    <nav className={styles.nav} ref={navRef} aria-label={t('Разделы сайта')}>
      {pill && (
        <span
          className={styles.navPill}
          style={{ transform: `translate(${pill.left}px, ${pill.top}px)`, width: pill.width, height: pill.height }}
          aria-hidden="true"
        />
      )}
      {tabs.map((tab) => {
        const meta = TAB_META[tab] || { label: tab, icon: 'sparkle' }
        const active = tab === activeTab
        return (
          <button
            type="button"
            key={tab}
            className={styles.navItem}
            aria-current={active ? 'page' : undefined}
            onClick={() => onTabChange(tab)}
          >
            <Icon name={meta.icon} size={18} />
            <span>{t(meta.label)}</span>
          </button>
        )
      })}
    </nav>
  )
}

export default NavTabs
