import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { GoogleAuthProvider, RecaptchaVerifier, createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signInWithPhoneNumber, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth'
import { doc, getDoc, runTransaction } from 'firebase/firestore'
import { auth, db } from '../../firebase.jsx'
import { ensureAdminProfile, ensureAdminProfileFromMarker, getAccountPhone, isAdminAccount } from '../../admin/adminAccess.js'
import { ensureUserNumber, setPhonePassword, takeNextUserNumber } from '../../shared/userAccount.js'
import { isPhoneLinkedToEmail, isValidEmail, resolveLoginEmail, savePhoneLogin } from '../../shared/phoneLogin.js'
import { compressProfilePhoto, formatPhone, getErrorMessage, getLoginErrorMessage, isPhoneEmail, phoneToEmail } from '../../utils.js'
import { t } from '../../shared/i18n/i18n.js'

// Вход и регистрация по SMS требуют платного тарифа Firebase (Blaze).
// false — регистрация «номер + пароль» без SMS (бесплатно). true — с подтверждением номера по SMS.
export const SMS_AUTH_ENABLED = false

const PHONE_PATTERN = /^\+996\d{9}$/

// Аккаунт пользователя и всё окно входа/регистрации: шаги, ошибки, обработчики форм.
// onHome — открыть главную вкладку, onError — показать ошибку сайта, onSignedOut — вызвать после выхода.
export function useAuthFlow({ onHome, onError, onSignedOut }) {
  const [firebaseUser, setFirebaseUser] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  // Ошибка загрузки/создания своего профиля (например, правила Firestore не опубликованы).
  const [profileError, setProfileError] = useState('')
  const [authOpen, setAuthOpen] = useState(false)
  const [authError, setAuthError] = useState('')
  const [profilePhoto, setProfilePhoto] = useState('')
  const [authStep, setAuthStep] = useState('login')
  const [authMode, setAuthMode] = useState('login')
  const [authNotice, setAuthNotice] = useState('')
  const [confirmationResult, setConfirmationResult] = useState(null)
  const [pendingProfile, setPendingProfile] = useState(null)
  const [pendingFirebaseUser, setPendingFirebaseUser] = useState(null)
  const [authBusy, setAuthBusy] = useState(false)
  // Номер, указанный при регистрации с email (у такого аккаунта номер не зашит в логин).
  const [registeredPhone, setRegisteredPhone] = useState('')
  const recaptchaVerifier = useRef(null)

  const handleSignedOut = useEffectEvent(() => onSignedOut())
  const handleProfileError = useEffectEvent((message) => onError(message))

  useEffect(() => {
    let requestId = 0
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const currentRequestId = ++requestId
      setFirebaseUser(user)
      if (!user) {
        setCurrentUser(null)
        handleSignedOut()
        setAuthReady(true)
        return
      }

      setProfileError('')
      const openProfileSetup = () => {
        setCurrentUser(null)
        setAuthOpen(true)
        setAuthStep('profile')
        setAuthMode('register')
      }
      try {
        const profile = await getDoc(doc(db, 'users', user.uid))
        if (currentRequestId !== requestId) return
        if (isAdminAccount(user) || profile.data()?.role === 'admin') {
          // Аккаунт из списка администраторов: создаём/повышаем профиль (панель — по адресу /admin).
          const adminProfile = await ensureAdminProfile(user)
          if (currentRequestId !== requestId) return
          setCurrentUser(await ensureUserNumber(user.uid, adminProfile))
          setAuthOpen(false)
          return
        }
        const marker = await getDoc(doc(db, 'admin', user.uid))
        if (marker.exists() && marker.data()?.role === 'admin') {
          const adminProfile = await ensureAdminProfileFromMarker(user)
          if (adminProfile && currentRequestId === requestId) {
            setCurrentUser(await ensureUserNumber(user.uid, adminProfile))
            setAuthOpen(false)
          }
        } else if (profile.exists()) {
          setCurrentUser(await ensureUserNumber(user.uid, { ...profile.data(), id: user.uid }))
          setAuthOpen(false)
        } else {
          openProfileSetup()
        }
      } catch (error) {
        if (currentRequestId === requestId) {
          handleProfileError(getErrorMessage(error))
          setProfileError(getErrorMessage(error))
          setCurrentUser(null)
        }
      } finally {
        if (currentRequestId === requestId) setAuthReady(true)
      }
    })
    return unsubscribe
  }, [])

  function resetSmsFlow() {
    recaptchaVerifier.current?.clear()
    recaptchaVerifier.current = null
    setConfirmationResult(null)
  }

  function openAccount() {
    setAuthError('')
    setProfilePhoto('')
    setConfirmationResult(null)
    setPendingProfile(null)
    setPendingFirebaseUser(null)
    setAuthNotice('')
    setRegisteredPhone('')
    setAuthStep(firebaseUser ? 'profile' : 'login')
    setAuthMode('login')
    setAuthOpen(true)
    window.scrollTo(0, 0)
  }

  // Пока профиль не создан (вошли, но анкету не заполнили), окно закрыть нельзя.
  const closeLocked = Boolean(firebaseUser && !currentUser)

  function closeAccount() {
    if (closeLocked) return
    resetSmsFlow()
    setPendingProfile(null)
    setPendingFirebaseUser(null)
    setAuthOpen(false)
  }

  function goToAuthStep(step) {
    setAuthMode(step === 'register' ? 'register' : 'login')
    setAuthError('')
    setAuthNotice('')
    setAuthStep(step)
  }

  // «Изменить номер» на шаге ввода SMS-кода.
  function changePhone() {
    resetSmsFlow()
    goToAuthStep(pendingProfile?.password ? 'register' : 'phone')
    setPendingProfile(null)
  }

  async function handleProfilePhoto(event) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    try {
      setProfilePhoto(await compressProfilePhoto(file))
      setAuthError('')
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : t('Не удалось обработать фотографию.'))
    }
  }

  async function createUserProfile(user, profile) {
    const accountPhone = getAccountPhone(user)
    const account = {
      uid: user.uid,
      name: profile.name,
      phone: accountPhone || profile.phone || '',
      email: isPhoneEmail(user.email) ? '' : user.email || '',
      authProvider: accountPhone ? 'phone' : user.providerData?.some((item) => item.providerId === 'password') ? 'email' : 'google',
      role: profile.role,
      // Сжатое фото хранится прямо в профиле (Firebase Storage на бесплатном тарифе недоступен).
      photo: profile.photo || '',
      registeredAt: new Date().toISOString(),
    }
    const userRef = doc(db, 'users', user.uid)
    const userNumber = await runTransaction(db, (transaction) => takeNextUserNumber(transaction, userRef, account))
    setCurrentUser({ ...account, userNumber, id: user.uid })
    setAuthOpen(false)
    setAuthStep('profile')
    setConfirmationResult(null)
    setPendingProfile(null)
    setPendingFirebaseUser(null)
    setRegisteredPhone('')
    onHome()
  }

  async function finishSignIn(user) {
    if (isAdminAccount(user)) {
      // Вход/регистрация администратора: без анкеты. Панель открывается по адресу /admin.
      const adminProfile = await ensureAdminProfile(user)
      setCurrentUser(await ensureUserNumber(user.uid, adminProfile))
      setPendingFirebaseUser(null)
      setPendingProfile(null)
      setAuthNotice('')
      setAuthOpen(false)
      return
    }
    setPendingFirebaseUser(user)
    setAuthStep('profile')
    const existingProfile = await getDoc(doc(db, 'users', user.uid))
    if (existingProfile.exists()) {
      const profile = { ...existingProfile.data(), id: user.uid }
      setCurrentUser(await ensureUserNumber(user.uid, profile))
      setPendingFirebaseUser(null)
      setPendingProfile(null)
      setAuthOpen(false)
      onHome()
    } else {
      setPendingProfile(null)
      setAuthNotice(authMode === 'login'
        ? t('Аккаунт не найден. Заполните данные ниже, чтобы зарегистрироваться.')
        : '')
      setAuthMode('register')
    }
  }

  // Общая обёртка: блокирует кнопки, ловит ошибку и показывает её в окне.
  async function runBusy(task, toMessage = getErrorMessage) {
    setAuthError('')
    setAuthBusy(true)
    try {
      await task()
    } catch (error) {
      setAuthError(toMessage(error))
    } finally {
      setAuthBusy(false)
    }
  }

  async function handleRegister(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const phone = formatPhone(String(form.get('phone') || '').trim())
    if (!PHONE_PATTERN.test(phone)) {
      setAuthError(t('Введите действующий номер Кыргызстана в формате +996 XXX XXX XXX.'))
      return
    }
    let password = ''
    if (authStep === 'register') {
      password = String(form.get('password') || '')
      if (password.length < 6) {
        setAuthError(t('Пароль должен быть не короче 6 символов.'))
        return
      }
      if (password !== String(form.get('passwordRepeat') || '')) {
        setAuthError(t('Пароли не совпадают.'))
        return
      }
    }
    // Email при регистрации необязателен. Если указан — по нему (и по номеру) можно входить.
    const email = authStep === 'register' ? String(form.get('email') || '').trim().toLowerCase() : ''
    if (email && !isValidEmail(email)) {
      setAuthError(t('Проверьте email: например, name@gmail.com. Или оставьте поле пустым.'))
      return
    }
    if (!SMS_AUTH_ENABLED) {
      // Бесплатная регистрация без SMS.
      await runBusy(async () => {
        if (await isPhoneLinkedToEmail(phone)) {
          throw new Error(t('Этот номер уже зарегистрирован. Войдите по номеру или email и паролю.'))
        }
        if (email) {
          const { user } = await createUserWithEmailAndPassword(auth, email, password).catch((error) => {
            if (error?.code === 'auth/email-already-in-use') {
              throw new Error(t('Этот email уже зарегистрирован. Войдите по email и паролю.'), { cause: error })
            }
            throw error
          })
          await savePhoneLogin(phone, email, user.uid)
          setRegisteredPhone(phone)
          await finishSignIn(user)
          return
        }
        // Без email: аккаунт «номер + пароль» на служебном email номера.
        const { user } = await createUserWithEmailAndPassword(auth, phoneToEmail(phone), password)
        await finishSignIn(user)
      })
      return
    }
    await runBusy(async () => {
      try {
        setPendingProfile({ phone, password })
        if (!recaptchaVerifier.current) {
          recaptchaVerifier.current = new RecaptchaVerifier(auth, 'recaptcha-container', { size: 'invisible' })
        }
        const confirmation = await signInWithPhoneNumber(auth, phone, recaptchaVerifier.current)
        setConfirmationResult(confirmation)
        setAuthStep('code')
      } catch (error) {
        recaptchaVerifier.current?.clear()
        recaptchaVerifier.current = null
        throw error
      }
    })
  }

  async function handleVerifyCode(event) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('verificationCode') || '').trim()
    if (!code || !confirmationResult || !pendingProfile) {
      setAuthError(t('Введите код из SMS.'))
      return
    }
    await runBusy(async () => {
      const result = await confirmationResult.confirm(code)
      resetSmsFlow()
      if (pendingProfile.password) await setPhonePassword(result.user, pendingProfile.phone, pendingProfile.password)
      await finishSignIn(result.user)
    })
  }

  async function handleGoogleSignIn() {
    await runBusy(async () => {
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      const result = await signInWithPopup(auth, provider)
      await finishSignIn(result.user)
    })
  }

  async function handlePasswordLogin(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') || '')
    // В поле «Email или номер телефона» можно ввести любое из двух.
    await runBusy(async () => {
      const loginEmail = await resolveLoginEmail(form.get('login'))
      const result = await signInWithEmailAndPassword(auth, loginEmail, password)
      await finishSignIn(result.user)
    }, getLoginErrorMessage)
  }

  async function handleCreateProfile(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') || '').trim()
    const roleChoice = String(form.get('role') || '')
    const user = pendingFirebaseUser || firebaseUser
    if (!user) {
      setAuthError(t('Сначала войдите через Google или подтвердите номер телефона.'))
      setAuthStep('login')
      return
    }
    let contactPhone = ''
    if (!getAccountPhone(user)) {
      contactPhone = formatPhone(String(form.get('contactPhone') || '').trim())
      if (!PHONE_PATTERN.test(contactPhone)) {
        setAuthError(t('Укажите номер телефона для связи в формате +996 XXX XXX XXX.'))
        return
      }
    }
    if (!name) {
      setAuthError(t('Укажите фамилию и имя.'))
      return
    }
    if (!['client', 'driver'].includes(roleChoice)) {
      setAuthError(t('Выберите тип аккаунта.'))
      return
    }
    await runBusy(() => createUserProfile(user, { name, role: roleChoice, photo: profilePhoto, phone: contactPhone }))
  }

  async function signOut() {
    try {
      await firebaseSignOut(auth)
      onHome()
    } catch (error) {
      onError(getErrorMessage(error))
    }
  }

  return {
    firebaseUser,
    currentUser,
    setCurrentUser,
    authReady,
    profileError,
    signOut,
    openAccount,
    // Всё, что нужно окну входа (AuthModal).
    modal: {
      open: authOpen,
      step: authStep,
      notice: authNotice,
      error: authError,
      busy: authBusy,
      closeLocked,
      profilePhoto,
      pendingPhone: pendingProfile?.phone,
      profileAccount: pendingFirebaseUser || firebaseUser,
      registeredPhone,
      onClose: closeAccount,
      onGoToStep: goToAuthStep,
      onChangePhone: changePhone,
      onProfilePhoto: handleProfilePhoto,
      onGoogle: handleGoogleSignIn,
      // Отправка формы: обработчик выбирается по текущему шагу.
      onSubmit: (event) => {
        const handler = {
          login: handlePasswordLogin,
          register: handleRegister,
          phone: handleRegister,
          code: handleVerifyCode,
        }[authStep] || handleCreateProfile
        return handler(event)
      },
    },
  }
}
