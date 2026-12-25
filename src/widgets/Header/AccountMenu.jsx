import { useEffect, useRef, useState } from 'react'
import Icon from '../../assets/components/svg/Icons.jsx'
import { TABS } from '../../app/router/routes.js'
import styles from './Header.module.scss'
import { t } from '../../shared/i18n/i18n.js'

const ROLE_NAMES = { driver: 'Водитель', client: 'Пассажир', admin: 'Администратор' }

// Кнопка аккаунта справа в шапке. Гость видит «Войти», вошедший — аватар и меню.
function AccountMenu({ user, onTabChange, onLogin, onSignOut }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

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

  if (!user) {
    return (
      <button type="button" className={styles.loginButton} onClick={onLogin}>
        <Icon name="user" size={18} />
        <span>{t('Войти')}</span>
      </button>
    )
  }

  const name = user.name || t('Мой аккаунт')
  const go = (tab) => {
    setOpen(false)
    onTabChange(tab)
  }
  const items = [
    { tab: TABS.profile, icon: 'user', label: 'Профиль и данные' },
    ...(user.role === 'driver' ? [{ tab: TABS.myAds, icon: 'car', label: 'Мои поездки' }] : []),
    { tab: TABS.history, icon: 'history', label: 'История поездок' },
    { tab: TABS.reviews, icon: 'star', label: 'Мои отзывы' },
  ]

  return (
    <div className={styles.account} ref={wrapRef}>
      <button
        type="button"
        className={styles.avatarButton}
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('Аккаунт: {name}', { name })}
      >
        {user.photo ? <img src={user.photo} alt="" /> : <span>{name.slice(0, 1).toUpperCase()}</span>}
      </button>
      {open && (
        <div className={styles.accountMenu} role="menu">
          <div className={styles.accountHead}>
            <strong>{name}</strong>
            <small>{t(ROLE_NAMES[user.role] || 'Пользователь')}</small>
          </div>
          {items.map((item) => (
            <button type="button" role="menuitem" key={item.tab} onClick={() => go(item.tab)}>
              <Icon name={item.icon} size={18} />{t(item.label)}
            </button>
          ))}
          <button
            type="button"
            role="menuitem"
            className={styles.menuDanger}
            onClick={() => {
              setOpen(false)
              onSignOut()
            }}
          >
            <Icon name="logout" size={18} />{t('Выйти')}
          </button>
        </div>
      )}
    </div>
  )
}

export default AccountMenu
