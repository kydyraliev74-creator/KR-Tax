import FormPage from '../../shared/ui/FormPage.jsx'
import AuthSwitch from './AuthSwitch.jsx'
import GoogleButton from './GoogleButton.jsx'
import LoginFields from './LoginFields.jsx'
import ProfileSetupFields from './ProfileSetupFields.jsx'
import RegisterFields from './RegisterFields.jsx'
import SmsCodeFields from './SmsCodeFields.jsx'
import SmsPhoneFields from './SmsPhoneFields.jsx'
import styles from './Auth.module.scss'
import { t } from '../../shared/i18n/i18n.js'

const TITLES = {
  login: 'Вход в аккаунт',
  register: 'Регистрация',
  phone: 'Вход по SMS-коду',
  code: 'Подтверждение телефона',
  profile: 'Настройка профиля',
}

function submitLabel(step, smsEnabled) {
  return {
    login: 'Войти',
    register: smsEnabled ? 'Получить SMS-код' : 'Зарегистрироваться',
    phone: 'Отправить SMS-код',
    code: 'Подтвердить код',
  }[step] || 'Создать профиль'
}

// Страница входа и регистрации (оформлена как вход в админ-панель).
// Состояние и обработчики приходят из useAuthFlow (поле modal).
function AuthPage({ modal, smsEnabled }) {
  const { step } = modal
  return (
    <FormPage
      eyebrow={t('KR Taxi · аккаунт')}
      title={t(TITLES[step])}
      onSubmit={modal.onSubmit}
      onBack={modal.onClose}
      backDisabled={modal.closeLocked}
    >
      {step === 'login' ? (
        <LoginFields notice={modal.notice} smsEnabled={smsEnabled} onSmsLogin={() => modal.onGoToStep('phone')} />
      ) : step === 'register' ? (
        <RegisterFields smsEnabled={smsEnabled} />
      ) : step === 'phone' ? (
        <SmsPhoneFields />
      ) : step === 'code' ? (
        <SmsCodeFields phone={modal.pendingPhone} onChangePhone={modal.onChangePhone} />
      ) : (
        <ProfileSetupFields
          notice={modal.notice}
          account={modal.profileAccount}
          registeredPhone={modal.registeredPhone}
          photo={modal.profilePhoto}
          onPhotoChange={modal.onProfilePhoto}
        />
      )}
      {modal.error && <p className="form-error" role="alert">{modal.error}</p>}
      <div id="recaptcha-container" />
      <button type="submit" className="submit-button" disabled={modal.busy}>
        {modal.busy ? t('Подождите…') : t(submitLabel(step, smsEnabled))}
      </button>

      {['login', 'register', 'phone'].includes(step) && (
        <>
          <GoogleButton onClick={modal.onGoogle} disabled={modal.busy}>
            {step === 'register' ? t('Регистрация через Gmail') : t('Войти через Gmail')}
          </GoogleButton>
          <AuthSwitch step={step} onGoToStep={modal.onGoToStep} />
        </>
      )}
      {step === 'phone' && (
        <button type="button" className={styles.forgot} onClick={() => modal.onGoToStep('login')}>{t('← Войти по номеру и паролю')}</button>
      )}
    </FormPage>
  )
}

export default AuthPage
