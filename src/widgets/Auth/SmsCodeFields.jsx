import { t } from '../../shared/i18n/i18n.js'
// Шаг «Код из SMS»: поле для 6 цифр и кнопка «Изменить номер».
function SmsCodeFields({ phone, onChangePhone }) {
  return (
    <>
      <p>{t('Введите код из SMS, отправленного на {phone}.', { phone })}</p>
      <label>{t('Код подтверждения')}
        <input name="verificationCode" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength="6" required />
      </label>
      <button type="button" className="sign-out-button" onClick={onChangePhone}>{t('Изменить номер')}</button>
    </>
  )
}

export default SmsCodeFields
