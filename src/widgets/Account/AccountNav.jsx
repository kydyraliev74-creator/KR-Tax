import Icon from '../../assets/components/svg/Icons.jsx'
import { t } from '../../shared/i18n/i18n.js'
import styles from './Account.module.scss'

// Меню разделов кабинета и красная кнопка «Выйти» внизу.
// На телефоне — горизонтальная лента, которую листают пальцем.
function AccountNav({ sections, activeTab, onNavigate, onSignOut }) {
  return (
    <nav className={styles.nav} aria-label={t('Разделы личного кабинета')}>
      {sections.map((section) => {
        const active = section.tab === activeTab
        return (
          <button
            type="button"
            key={section.tab}
            className={active ? `${styles.navItem} ${styles.navItemActive}` : styles.navItem}
            aria-current={active ? 'page' : undefined}
            onClick={() => onNavigate(section.tab)}
          >
            <Icon name={section.icon} size={19} />
            <span>{t(section.label)}</span>
            {section.external && <Icon name="arrowRight" size={15} className={styles.navArrow} />}
          </button>
        )
      })}
      <span className={styles.navDivider} aria-hidden="true" />
      <button type="button" className={`${styles.navItem} ${styles.navLogout}`} onClick={onSignOut}>
        <Icon name="logout" size={19} />
        <span>{t('Выйти')}</span>
      </button>
    </nav>
  )
}

export default AccountNav
