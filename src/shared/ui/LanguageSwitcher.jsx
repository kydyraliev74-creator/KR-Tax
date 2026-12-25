import { useEffect, useRef, useState } from 'react'
import Icon from '../../assets/components/svg/Icons.jsx'
import { LANGUAGES, t, useLanguage } from '../i18n/i18n.js'
import styles from './LanguageSwitcher.module.scss'

// Кнопка выбора языка: КЫР / РУС / ENG. Выбор запоминается в браузере.
function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const currentLanguage = LANGUAGES.find((item) => item.code === language)

  useEffect(() => {
    if (!open) return undefined
    const close = (event) => {
      if (event.type === 'keydown' ? event.key === 'Escape' : !wrapRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('Язык сайта: {name}', { name: currentLanguage.name })}
        title={t('Язык сайта')}
      >
        <Icon name="globe" size={17} />
        <span>{currentLanguage.short}</span>
      </button>
      {open && (
        <div className={styles.menu} role="menu">
          {LANGUAGES.map((item) => (
            <button
              type="button"
              role="menuitemradio"
              aria-checked={item.code === language}
              key={item.code}
              lang={item.code}
              onClick={() => {
                setLanguage(item.code)
                setOpen(false)
              }}
            >
              <b>{item.short}</b>
              <span>{item.name}</span>
              {item.code === language && <Icon name="check" size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default LanguageSwitcher
