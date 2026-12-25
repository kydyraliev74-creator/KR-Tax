import taxiEmblem from '../../assets/components/svg/taxi-emblem.svg'
import styles from './FormPage.module.scss'
import { t } from '../i18n/i18n.js'
import LanguageSwitcher from './LanguageSwitcher.jsx'

// Страница с одной формой по центру (вход, регистрация, вход в админ-панель):
// логотип, подпись, крупный заголовок, карточка с полями и «← Вернуться на сайт».
function FormPage({ eyebrow, title, onSubmit, onBack, backDisabled = false, backLabel, children }) {
  return (
    <main className={styles.page}>
      <span className={styles.glow} aria-hidden="true" />
      <span className={styles.glow} aria-hidden="true" />
      <div className={styles.language}><LanguageSwitcher /></div>
      <section className={styles.gate}>
        <img className={styles.logo} src={taxiEmblem} alt="KR Taxi" />
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <form className={`profile-form account-form ${styles.form}`} onSubmit={onSubmit}>
          {children}
          {onBack && (
            <button type="button" className={styles.back} onClick={onBack} disabled={backDisabled}>{backLabel || t('← Вернуться на сайт')}</button>
          )}
        </form>
      </section>
    </main>
  )
}

export default FormPage
