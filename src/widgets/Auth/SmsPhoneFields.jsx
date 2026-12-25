import PhoneInput from './PhoneInput.jsx'
import { t } from '../../shared/i18n/i18n.js'

// Шаг «Вход по SMS»: только номер телефона (работает при SMS_AUTH_ENABLED = true).
function SmsPhoneFields() {
  return (
    <>
      <label>{t('Номер телефона')}<PhoneInput name="phone" /></label>
      <p className="account-notice">{t('Мы отправим одноразовый SMS-код для входа.')}</p>
    </>
  )
}

export default SmsPhoneFields
