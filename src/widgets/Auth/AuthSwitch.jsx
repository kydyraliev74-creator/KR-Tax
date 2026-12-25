import styles from './Auth.module.scss'
import { t } from '../../shared/i18n/i18n.js'

// Зелёная ссылка под кнопкой Gmail: переключает «Вход» ↔ «Регистрация».
function AuthSwitch({ step, onGoToStep }) {
  return step === 'register' ? (
    <button type="button" className={styles.switch} onClick={() => onGoToStep('login')}>{t('Уже есть аккаунт? Войти')}</button>
  ) : (
    <button type="button" className={styles.switch} onClick={() => onGoToStep('register')}>{t('Нет аккаунта? Зарегистрироваться')}</button>
  )
}

export default AuthSwitch
