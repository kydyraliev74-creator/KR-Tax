import PasswordField from './PasswordField.jsx'
import styles from './Auth.module.scss'
import { t } from '../../shared/i18n/i18n.js'

// Шаг «Вход»: email или номер (одно поле, без маски номера), пароль и подсказка «Забыли пароль?».
function LoginFields({ notice, smsEnabled, onSmsLogin }) {
  return (
    <>
      {notice && <p className="account-notice auth-notice-highlight">{notice}</p>}
      <label>{t('Email или номер телефона')}
        <input name="login" type="text" autoComplete="username" required placeholder={t('name@gmail.com или 0555 123 456')} />
      </label>
      <PasswordField name="password" label={t('Пароль')} autoComplete="current-password" />
      {smsEnabled ? (
        <button type="button" className={styles.forgot} onClick={onSmsLogin}>
          {t('Забыли пароль? Войти по SMS-коду')}
        </button>
      ) : (
        <p className="account-notice">{t('Забыли пароль? Напишите в поддержку сайта (контакты внизу страницы).')}</p>
      )}
    </>
  )
}

export default LoginFields
