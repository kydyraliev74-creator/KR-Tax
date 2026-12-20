import { useState } from 'react'
import styles from './Auth.module.scss'

// Поле пароля с кнопкой «показать / скрыть».
function PasswordField({ name, label, autoComplete }) {
  const [visible, setVisible] = useState(false)
  return (
    <label>
      {label}
      <span className={styles.passwordWrap}>
        <input name={name} type={visible ? 'text' : 'password'} autoComplete={autoComplete} required minLength={6} placeholder="Не меньше 6 символов" />
        <button
          type="button"
          className={styles.eye}
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
        >
          {visible ? 'Скрыть' : 'Показать'}
        </button>
      </span>
    </label>
  )
}

export default PasswordField
