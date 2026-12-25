import PasswordField from './PasswordField.jsx'
import PhoneInput from './PhoneInput.jsx'
import { t } from '../../shared/i18n/i18n.js'

// Шаг «Регистрация»: номер (обязательно), email (по желанию) и пароль два раза.
function RegisterFields({ smsEnabled }) {
  return (
    <>
      <label>{t('Номер телефона')}<PhoneInput name="phone" /></label>
      <label>{t('Email (необязательно)')}
        <input name="email" type="email" autoComplete="email" placeholder="name@gmail.com" />
      </label>
      <PasswordField name="password" label={t('Придумайте пароль')} autoComplete="new-password" />
      <PasswordField name="passwordRepeat" label={t('Повторите пароль')} autoComplete="new-password" />
      <p className="account-notice">
        {smsEnabled
          ? t('Мы отправим SMS-код, чтобы подтвердить, что номер ваш. Дальше вы будете входить по номеру и паролю.')
          : t('Входить можно по номеру или по email (если указали) с этим паролем. Запомните пароль.')}
      </p>
    </>
  )
}

export default RegisterFields
