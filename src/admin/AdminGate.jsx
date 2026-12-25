import { useEffect, useState } from 'react'
import { EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase.jsx'
import GoogleButton from '../widgets/Auth/GoogleButton.jsx'
import PasswordField from '../widgets/Auth/PasswordField.jsx'
import FormPage from '../shared/ui/FormPage.jsx'
import { resolveLoginEmail } from '../shared/phoneLogin.js'
import { getLoginErrorMessage } from '../utils.js'
import { ensureAdminProfile, ensureAdminProfileFromMarker, isAdminAccount } from './adminAccess.js'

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
        const profile = await ensureAdminProfile(firebaseUser)
        onUnlock(firebaseUser.uid, profile)
        return
      }

      const loginEmail = await resolveLoginEmail(form.get('login'))
      const { user } = await signInWithEmailAndPassword(auth, loginEmail, password)
      await unlockAsAdmin(user)
    } catch (loginError) {
      setError(getLoginErrorMessage(loginError))
    } finally {
      setBusy(false)
    }
  }

  // Вход через Gmail: Google сам проверяет пароль, поэтому отдельный пароль администратора не нужен.
  async function handleGoogle() {
    setError('')
    setBusy(true)
    try {
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      const { user } = await signInWithPopup(auth, provider)
      await unlockAsAdmin(user)
    } catch (googleError) {
      setError(getLoginErrorMessage(googleError))
    } finally {
      setBusy(false)
    }
  }

  // Проверяет, что вошедший аккаунт — администратор, и открывает панель.
  async function unlockAsAdmin(user) {
    const profile = await getDoc(doc(db, 'users', user.uid))
    let isMarkerAdmin = false
    let unlockedProfile = profile.exists() ? { ...profile.data(), id: user.uid } : null
    if (isAdminAccount(user) || profile.data()?.role === 'admin') {
      unlockedProfile = await ensureAdminProfile(user)
    } else {
      const marker = await getDoc(doc(db, 'admin', user.uid))
      isMarkerAdmin = marker.exists() && marker.data()?.role === 'admin'
      if (isMarkerAdmin) unlockedProfile = await ensureAdminProfileFromMarker(user)
    }
    if (profile.data()?.role !== 'admin' && !isAdminAccount(user) && !isMarkerAdmin) {
      await signOut(auth)
      setError('Этот аккаунт не является администратором.')
      return
    }
    onUnlock(user.uid, unlockedProfile)
  }

  return (
    <FormPage eyebrow="KR Taxi · служебный раздел" title="Вход в админ-панель" onSubmit={handleSubmit} onBack={onExit}>
      {notice && <p className="account-notice auth-notice-highlight">{notice}</p>}
      {confirmCurrent ? (
        <p className="account-notice">Подтвердите пароль администратора, чтобы открыть панель.</p>
      ) : (
        <>
          {adminWithoutPassword && (
            <p className="account-notice">
              Вы вошли через Gmail. Нажмите «Войти через Gmail» ниже, чтобы подтвердить вход, или войдите номером телефона с паролем.
            </p>
          )}
          <label>Email или номер телефона администратора
            <input name="login" type="text" autoComplete="username" required placeholder="admin@example.com или +996 555 123 456" />
          </label>
        </>
      )}
      <PasswordField name="password" label="Пароль" autoComplete="current-password" />
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="submit-button" disabled={busy}>{busy ? 'Проверяем…' : 'Открыть админ-панель'}</button>
      <GoogleButton onClick={handleGoogle} disabled={busy} />
    </FormPage>
  )
}

export default AdminGate
