import GoogleIcon from '../../assets/components/svg/GoogleIcon.jsx'
import styles from './Auth.module.scss'
import { t } from '../../shared/i18n/i18n.js'

// Разделитель «или» и большая кнопка входа через Gmail.
// Одинаково выглядит в окне входа, регистрации и в админ-панели (/admin).
function GoogleButton({ onClick, disabled, children }) {
  return (
    <>
      <p className={styles.divider}>{t('или')}</p>
      <button type="button" className={styles.google} onClick={onClick} disabled={disabled}>
        <GoogleIcon />
        {children || t('Войти через Gmail')}
      </button>
    </>
  )
}

export default GoogleButton
