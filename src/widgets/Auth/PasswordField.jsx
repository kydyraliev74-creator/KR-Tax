import { useState } from 'react'
import EyeIcon from '../../assets/components/svg/EyeIcon.jsx'
import EyeOffIcon from '../../assets/components/svg/EyeOffIcon.jsx'
import styles from './Auth.module.scss'
import { t } from '../../shared/i18n/i18n.js'

// Поле пароля с кнопкой-глазом «показать / скрыть».
function PasswordField({ name, label, autoComplete }) {
  const [visible, setVisible] = useState(false)
  const hint = visible ? t('Скрыть пароль') : t('Показать пароль')
  return (
    <label>
      {label}
      <span className={styles.passwordWrap}>
        <input name={name} type={visible ? 'text' : 'password'} autoComplete={autoComplete} required minLength={6} placeholder={t('Не меньше 6 символов')} />
        <button
          type="button"
          className={styles.eye}
          onClick={() => setVisible((value) => !value)}
          aria-label={hint}
          title={hint}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </span>
    </label>
  )
}

export default PasswordField
