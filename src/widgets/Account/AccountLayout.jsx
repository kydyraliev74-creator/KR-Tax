import { TABS } from '../../app/router/routes.js'
import { t } from '../../shared/i18n/i18n.js'
import AccountNav from './AccountNav.jsx'
import AccountUserCard from './AccountUserCard.jsx'
import { getAccountSections } from './accountSections.js'
import styles from './Account.module.scss'

// Каркас личного кабинета: «Главная / Личный кабинет / Раздел»,
// слева карточка пользователя и меню, справа карточка с выбранным разделом.
function AccountLayout({ tab, user, onNavigate, onSignOut, children }) {
  const sections = getAccountSections(user.role)
  const current = sections.find((section) => section.tab === tab) || sections[0]

  return (
    <div className={styles.page}>
      <nav className={styles.breadcrumbs} aria-label={t('Вы находитесь здесь')}>
        <button type="button" onClick={() => onNavigate(TABS.today)}>{t('Главная')}</button>
        <span aria-hidden="true">/</span>
        <button type="button" onClick={() => onNavigate(TABS.profile)}>{t('Личный кабинет')}</button>
        <span aria-hidden="true">/</span>
        <b>{t(current.label)}</b>
      </nav>

      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <AccountUserCard user={user} />
          <AccountNav sections={sections} activeTab={tab} onNavigate={onNavigate} onSignOut={onSignOut} />
        </aside>

        <section className={styles.content} aria-labelledby="account-title">
          <header className={styles.contentHeader}>
            <h1 id="account-title">{t(current.label)}</h1>
            {current.subtitle && <p>{t(current.subtitle)}</p>}
          </header>
          <div className={styles.contentBody} key={tab}>{children}</div>
        </section>
      </div>
    </div>
  )
}

export default AccountLayout
