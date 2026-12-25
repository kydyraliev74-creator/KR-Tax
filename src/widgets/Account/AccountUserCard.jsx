import Icon from '../../assets/components/svg/Icons.jsx'
import { t } from '../../shared/i18n/i18n.js'
import styles from './Account.module.scss'

const ROLE_NAMES = { driver: 'Водитель', client: 'Пассажир', admin: 'Администратор' }
const ROLE_ICONS = { driver: 'car', client: 'user', admin: 'shield' }

// «Айбек Осмонов» → «АО».
function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0]?.slice(0, 2) || '?').toUpperCase()
}

// Карточка вверху кабинета: фото или инициалы, имя, телефон / email и бейдж роли.
function AccountUserCard({ user }) {
  return (
    <div className={styles.userCard}>
      <span className={styles.userAvatar}>
        {user.photo ? <img src={user.photo} alt="" /> : initials(user.name)}
      </span>
      <div className={styles.userText}>
        <strong>{user.name || t('Мой аккаунт')}</strong>
        <small>{user.phone || user.email}</small>
        <span className={styles.userBadge}>
          <Icon name={ROLE_ICONS[user.role] || 'user'} size={14} />
          {t(ROLE_NAMES[user.role] || 'Пользователь')}
        </span>
      </div>
    </div>
  )
}

export default AccountUserCard
