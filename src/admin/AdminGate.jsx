import { useEffect, useState } from 'react'
import { EmailAuthProvider, reauthenticateWithCredential, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase.jsx'
import PasswordField from '../widgets/Auth/PasswordField.jsx'
import PhoneInput from '../widgets/Auth/PhoneInput.jsx'
import { formatPhone, getLoginErrorMessage, phoneToEmail } from '../utils.js'
import { isAdminAccount } from './adminAccess.js'
import styles from './AdminGate.module.scss'

// Вход в админ-панель по адресу /admin: всегда спрашивает пароль администратора.
// Если админ уже вошёл на сайте — подтверждает пароль текущего аккаунта (повторная проверка),
// иначе — вход по номеру телефона и паролю.
function AdminGate({ firebaseUser, isAdmin, notice, onUnlock, onExit }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Пока вводится пароль, заранее загружаем код панели — после входа она откроется сразу.
  useEffect(() => {
    import('./AdminPanel.jsx')
  }, [])
  const passwordEmail = firebaseUser?.providerData.some((provider) => provider.providerId === 'password') ? firebaseUser.email : ''
  const confirmCurrent = Boolean(isAdmin && passwordEmail)
  const adminWithoutPassword = Boolean(isAdmin && !passwordEmail)

  async function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') || '')
    setError('')
    setBusy(true)
    try {
      if (confirmCurrent) {
        await reauthenticateWithCredential(firebaseUser, EmailAuthProvider.credential(passwordEmail, password))
        onUnlock(firebaseUser.uid)
        return
      }

      const phone = formatPhone(String(form.get('phone') || '').trim())
      if (!/^\+996\d{9}$/.test(phone)) {
        setError('Введите номер в формате +996 XXX XXX XXX.')
        return
      }
      const { user } = await signInWithEmailAndPassword(auth, phoneToEmail(phone), password)
      const profile = await getDoc(doc(db, 'users', user.uid))
      if (profile.data()?.role !== 'admin' && !isAdminAccount(user)) {
        await signOut(auth)
        setError('Этот аккаунт не является администратором.')
        return
      }
      onUnlock(user.uid)
    } catch (loginError) {
      setError(getLoginErrorMessage(loginError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="main-content">
      <section className={`profile-page ${styles.gate}`}>
        <p className="eyebrow">KR Taxi · служебный раздел</p>
        <h1>Вход в админ-панель</h1>
        <form className={`profile-form ${styles.form}`} onSubmit={handleSubmit}>
          {notice && <p className="account-notice auth-notice-highlight">{notice}</p>}
          {confirmCurrent ? (
            <p className="account-notice">Подтвердите пароль администратора, чтобы открыть панель.</p>
          ) : (
            <>
              {adminWithoutPassword && (
                <p className="account-notice">
                  У аккаунта, в который вы вошли (через Gmail), нет пароля. Войдите номером телефона и паролем администратора.
                </p>
              )}
              <label>Номер телефона администратора
                <PhoneInput name="phone" autoComplete="username" />
              </label>
            </>
          )}
          <PasswordField name="password" label="Пароль" autoComplete="current-password" />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="submit-button" disabled={busy}>{busy ? 'Проверяем…' : 'Открыть админ-панель'}</button>
          <button type="button" className={styles.back} onClick={onExit}>← Вернуться на сайт</button>
        </form>
      </section>
    </main>
  )
}

export default AdminGate
