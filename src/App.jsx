import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { EmailAuthProvider, GoogleAuthProvider, RecaptchaVerifier, createUserWithEmailAndPassword, linkWithCredential, onAuthStateChanged, signInWithEmailAndPassword, signInWithPhoneNumber, signInWithPopup, signOut as firebaseSignOut, updatePassword } from 'firebase/auth'
import { addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, runTransaction, setDoc, updateDoc, where } from 'firebase/firestore'
import Header from './widgets/Header/Header.jsx'
import Footer from './widgets/Footer/Footer.jsx'
import { NewsFeed } from './widgets/News/News.jsx'
import { ADMIN_PATH, ensureAdminProfile, getAccountPhone, isAdminAccount } from './admin/adminAccess.js'
import { describeBan, getActiveBan } from './admin/bans.js'
import { compressCarPhoto, compressProfilePhoto, formatPhone, formatUserId, getAdPhotos, getErrorMessage, getLoginErrorMessage, isPhoneEmail, phoneToEmail } from './utils.js'
import { getNavTabs } from './navigation.js'
import profileIdStyles from './widgets/Profile/ProfileId.module.scss'
import PasswordField from './widgets/Auth/PasswordField.jsx'
import PhoneInput from './widgets/Auth/PhoneInput.jsx'
import authStyles from './widgets/Auth/Auth.module.scss'
import { useSwipeNavigation } from './hooks/useSwipeNavigation.js'
import swipeStyles from './widgets/SwipeTabs/SwipeTabs.module.scss'
import { auth, db } from './firebase.jsx'
import './App.css'

// Вход и регистрация по SMS требуют платного тарифа Firebase (Blaze).
// false — регистрация «номер + пароль» без SMS (бесплатно). true — с подтверждением номера по SMS.
const SMS_AUTH_ENABLED = false

const AdDetails = lazy(() => import('./AdDetails.jsx'))
const AdminPanel = lazy(() => import('./admin/AdminPanel.jsx'))
const AdminGate = lazy(() => import('./admin/AdminGate.jsx'))

function isAdminPath(pathname) {
  return pathname.replace(/\/+$/, '') === ADMIN_PATH
}

// Через сколько минут бездействия админ-панель закрывается и снова спрашивает пароль.
const ADMIN_IDLE_MINUTES = 15
const ReviewsPage = lazy(() => import('./widgets/Reviews/Reviews.jsx'))
const AiChat = lazy(() => import('./widgets/AiChat/AiChat.jsx'))

const locations = {
  'Баткенская область': {
    'Баткенский район': ['Баткен', 'Кызыл-Кия'],
    'Лейлекский район': ['Раззаков', 'Кулунду', 'Самаркандек'],
    'Кадамжайский район': ['Кадамжай', 'Пульгон', 'Чаувай'],
  },
  'Джалал-Абадская область': {
    'Базар-Коргонский район': ['Базар-Коргон', 'Кок-Джангак'],
    'Ала-Букинский район': ['Ала-Бука', 'Таш-Кумыр'],
    'Токтогульский район': ['Токтогуль', 'Кетмен-Тобо'],
    'Сузакский район': ['Сузак', 'Кок-Арт'],
    'Аксыйский район': ['Кербен', 'Кара-Жыгач'],
    'Ноокенский район': ['Массы', 'Кочкор-Ата'],
    'Чаткальский район': ['Каныш-Кыя', 'Терек-Сай'],
    'Тогуз-Тороуский район': ['Казарман'],
  },
  'Иссык-Кульская область': {
    'Иссык-Кульский район': ['Чолпон-Ата', 'Бостери', 'Тамчы'],
    'Тюпский район': ['Тюп', 'Каракол'],
    'Тонский район': ['Боконбаево', 'Каджи-Сай'],
    'Жети-Огузский район': ['Кызыл-Суу', 'Барскоон'],
    'Ак-Суйский район': ['Теплоключенка', 'Ак-Суу'],
  },
  'Нарынская область': {
    'Нарынский район': ['Нарын', 'Джаны-Талап'],
    'Ак-Талинский район': ['Баетово', 'Жаны-Талаа'],
    'Ат-Башынский район': ['Ат-Башы', 'Кош-Дебе'],
    'Жумгалский район': ['Чаек', 'Кочкорка'],
    'Кочкорский район': ['Кочкор', 'Кара-Суу'],
  },
  'Ошская область': {
    'Кара-Суйский район': ['Кара-Суу', 'Нурлат'],
    'Ноокатский район': ['Ноокат', 'Жаны-Ноокат'],
    'Кара-Кулжинский район': ['Кара-Кульжа', 'Янгы-Арык'],
    'Алайский район': ['Гульча', 'Курумдык'],
    'Араванский район': ['Араван', 'Нуркент'],
    'Узгенский район': ['Узген', 'Мырза-Аке'],
    'Чон-Алайский район': ['Дароот-Коргон', 'Кашка-Суу'],
  },
  'Таласская область': {
    'Таласский район': ['Талас', 'Манас'],
    'Бакай-Атинский район': ['Бакай-Ата', 'Оогон-Талас'],
    'Айтматовский район': ['Кызыл-Адыр', 'Шекер'],
    'Манасский район': ['Покровка', 'Кызыл-Октябрь'],
  },
  'Чуйская область': {
    'Сокулукский район': ['Сокулук', 'Шопоков', 'Кант'],
    'Аламудунский район': ['Лебединовка', 'Ленинское'],
    'Ысык-Атинский район': ['Камышановка', 'Токмок'],
    'Жайылский район': ['Кара-Балта', 'Каинды'],
    'Московский район': ['Беловодское', 'Петровка'],
    'Панфиловский район': ['Панфиловское', 'Каинды'],
    'Чуйский район': ['Чуй', 'Ак-Бешим'],
    'Кеминский район': ['Кемин', 'Орловка'],
    'город Токмок': ['Токмок'],
  },
}

const OTHER_LOCATION = '__other__'
const MAX_CAR_PHOTOS = 5

const ADMIN_USER_NUMBER = 1
const MAX_USER_NUMBER = 9999999

// Берёт следующий свободный 7-значный ID из counters/users и записывает его пользователю.
// Если user передан, номер добавляется к существующему профилю (аккаунты, созданные до появления ID).
async function takeNextUserNumber(transaction, userRef, newAccount) {
  const counterRef = doc(db, 'counters', 'users')
  const counter = await transaction.get(counterRef)
  // 0000001 зарезервирован за администратором, обычные пользователи начинают с 0000002.
  const last = counter.exists() ? Number(counter.data().last) || ADMIN_USER_NUMBER : ADMIN_USER_NUMBER
  const next = last + 1
  if (next > MAX_USER_NUMBER) throw new Error('Достигнут лимит 7-значных ID пользователей.')
  transaction.set(counterRef, { last: next })
  if (newAccount) transaction.set(userRef, { ...newAccount, userNumber: next })
  else transaction.update(userRef, { userNumber: next })
  return next
}

async function ensureUserNumber(uid, profile) {
  if (Number.isInteger(profile.userNumber)) return profile
  try {
    const userRef = doc(db, 'users', uid)
    const userNumber = await runTransaction(db, async (transaction) => {
      const fresh = await transaction.get(userRef)
      if (Number.isInteger(fresh.data()?.userNumber)) return fresh.data().userNumber
      return takeNextUserNumber(transaction, userRef)
    })
    return { ...profile, userNumber }
  } catch (error) {
    console.error('Не удалось выдать ID пользователя:', error)
    return profile
  }
}

// Привязывает пароль к аккаунту, вошедшему по SMS (или меняет уже привязанный).
async function setPhonePassword(user, phone, password) {
  if (user.providerData.some((provider) => provider.providerId === 'password')) {
    await updatePassword(user, password)
    return
  }
  try {
    await linkWithCredential(user, EmailAuthProvider.credential(phoneToEmail(phone), password))
  } catch (error) {
    if (error?.code === 'auth/email-already-in-use' || error?.code === 'auth/credential-already-in-use') {
      throw new Error('Этот номер уже зарегистрирован. Войдите по номеру и паролю.', { cause: error })
    }
    throw error
  }
}

function ProfilePage({ user, onSave, onSignOut }) {
  const [name, setName] = useState(user.name)
  const [photo, setPhoto] = useState(user.photo || '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handlePhotoChange(event) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    try {
      setPhoto(await compressProfilePhoto(file))
      setError('')
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : 'Не удалось обработать фотографию.')
    }
  }

  async function submitProfile(event) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Укажите фамилию и имя.')
      return
    }
    setSaving(true)
    try {
      await onSave(name, photo)
      setError('')
      window.alert('Профиль сохранён.')
    } catch (saveError) {
      setError(getErrorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="profile-page">
      <p className="eyebrow">Личный кабинет</p>
      <h1>{user.role === 'driver' ? 'Профиль водителя' : user.role === 'admin' ? 'Профиль администратора' : 'Профиль клиента'}</h1>
      <form className="profile-form" onSubmit={submitProfile}>
        <div className="profile-avatar">
          {photo ? <img src={photo} alt={`Фото ${name}`} /> : <span>{name.slice(0, 1).toUpperCase()}</span>}
        </div>
        <div className={profileIdStyles.idCard}>
          <span className={profileIdStyles.label}>ID пользователя<small>Выдаётся автоматически и не меняется</small></span>
          <strong className={profileIdStyles.value}>{formatUserId(user.userNumber)}</strong>
        </div>
        <label>Фамилия и имя<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
        <label>Телефон<input value={user.phone || ''} readOnly /></label>
        {user.email && <label>Gmail<input value={user.email} readOnly /></label>}
        <label className="photo-upload-label">Фото профиля (необязательно)
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="submit-button" disabled={saving}>{saving ? 'Сохраняем…' : 'Сохранить профиль'}</button>
        <button type="button" className="sign-out-button" onClick={onSignOut}>Выйти из аккаунта</button>
      </form>
    </section>
  )
}

function App() {
  const [ads, setAds] = useState([])
  const [activeTab, setActiveTab] = useState('Сегодня')
  const [slideDirection, setSlideDirection] = useState(0)
  const [myAdsFilter, setMyAdsFilter] = useState('all')
  const [selectedOblast, setSelectedOblast] = useState('')
  const [selectedDistrict, setSelectedDistrict] = useState('')
  const [selectedSettlement, setSelectedSettlement] = useState('')
  const [search, setSearch] = useState('')
  const [selectedAdId, setSelectedAdId] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingAd, setEditingAd] = useState(null)
  const [openMenuId, setOpenMenuId] = useState(null)
  const [formOblast, setFormOblast] = useState('')
  const [formDistrict, setFormDistrict] = useState('')
  const [formSettlement, setFormSettlement] = useState('')
  const [photoData, setPhotoData] = useState([])
  const [photoProcessing, setPhotoProcessing] = useState(false)
  const [formError, setFormError] = useState('')
  const [currentUser, setCurrentUser] = useState(null)
  const [firebaseUser, setFirebaseUser] = useState(null)
  const [trips, setTrips] = useState([])
  const [reviews, setReviews] = useState([])
  const [newsItems, setNewsItems] = useState([])
  const [newsError, setNewsError] = useState('')
  const [authReady, setAuthReady] = useState(false)
  const [dataError, setDataError] = useState('')
  const [dataLoading, setDataLoading] = useState(true)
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
  const recaptchaVerifier = useRef(null)
  const [supportDetails, setSupportDetails] = useState('')
  const photoTaskId = useRef(0)
  const [theme, setTheme] = useState(() => localStorage.getItem('krtax-theme') || 'light')
  // Адрес страницы: /admin открывает экран пароля и админ-панель.
  const [pathname, setPathname] = useState(() => window.location.pathname)
  // uid администратора, который ввёл пароль на /admin. Хранится только в памяти:
  // после перезагрузки страницы или выхода пароль спросят снова.
  const [adminUnlockedUid, setAdminUnlockedUid] = useState(null)
  const [adminLockNotice, setAdminLockNotice] = useState('')
  // Профиль пользователя, открытого админом через «Открыть как пользователь» (или null).
  const [viewAsUser, setViewAsUser] = useState(null)
  const [banNotice, setBanNotice] = useState('')
  // Ошибка загрузки/создания своего профиля (например, правила Firestore не опубликованы).
  const [profileError, setProfileError] = useState('')
  const firebaseUid = firebaseUser?.uid
  // Настоящий админ определяется по своему аккаунту, а не по открытому профилю.
  const isAdmin = currentUser?.role === 'admin'
  // От чьего имени показывается сайт: обычно — свой профиль, в режиме просмотра — выбранного пользователя.
  const actingUser = viewAsUser || currentUser
  const actingUid = viewAsUser ? viewAsUser.id : firebaseUid
  const role = actingUser?.role || 'guest'
  const isDriver = role === 'driver'
  const currentDate = new Date()
  const today = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`
  const myAdsStats = useMemo(() => {
    const ownedAds = ads.filter((ad) => ad.ownerUid === actingUid)
    const upcomingAds = ownedAds.filter((ad) => ad.date >= today)
    return {
      total: ownedAds.length,
      upcoming: upcomingAds.length,
      completed: ownedAds.length - upcomingAds.length,
      availableSeats: upcomingAds.reduce((total, ad) => total + (Number(ad.seats) || 0), 0),
    }
  }, [ads, actingUid, today])

  useEffect(() => {
    let requestId = 0
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const currentRequestId = ++requestId
      setFirebaseUser(user)
      if (!user) {
        setCurrentUser(null)
        setTrips([])
        setReviews([])
        setViewAsUser(null)
        setAdminUnlockedUid(null)
        setAuthReady(true)
        return
      }

      setProfileError('')
      try {
        const profile = await getDoc(doc(db, 'users', user.uid))
        if (currentRequestId !== requestId) return
        if (isAdminAccount(user) && profile.data()?.role !== 'admin') {
          // Аккаунт из списка администраторов: создаём/повышаем профиль (панель — по адресу /admin).
          const adminProfile = await ensureAdminProfile(user, takeNextUserNumber)
          if (currentRequestId !== requestId) return
          setCurrentUser(await ensureUserNumber(user.uid, adminProfile))
          setAuthOpen(false)
        } else if (profile.exists()) {
          setCurrentUser(await ensureUserNumber(user.uid, { ...profile.data(), id: user.uid }))
          setAuthOpen(false)
        } else {
          setCurrentUser(null)
          setTrips([])
          setAuthOpen(true)
          setAuthStep('profile')
          setAuthMode('register')
        }
      } catch (error) {
        if (currentRequestId === requestId) {
          setDataError(getErrorMessage(error))
          setProfileError(getErrorMessage(error))
          setCurrentUser(null)
        }
      } finally {
        if (currentRequestId === requestId) setAuthReady(true)
      }
    })
    return unsubscribe
  }, [])

  // Кнопки «назад/вперёд» браузера между сайтом и /admin.
  // Ушли со страницы /admin — панель закрывается, при возврате пароль спросят снова.
  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname)
      // Вернулись в админку — режим «Открыть как пользователь» заканчивается.
      if (isAdminPath(window.location.pathname)) setViewAsUser(null)
      else setAdminUnlockedUid(null)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Автоблокировка админ-панели при бездействии (компьютер оставили открытым).
  useEffect(() => {
    if (!adminUnlockedUid) return undefined
    let timer
    const restart = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        setAdminUnlockedUid(null)
        setViewAsUser(null)
        setAdminLockNotice(`Панель закрыта: не было действий ${ADMIN_IDLE_MINUTES} минут. Введите пароль снова.`)
      }, ADMIN_IDLE_MINUTES * 60 * 1000)
    }
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart']
    events.forEach((name) => window.addEventListener(name, restart, { passive: true }))
    restart()
    return () => {
      clearTimeout(timer)
      events.forEach((name) => window.removeEventListener(name, restart))
    }
  }, [adminUnlockedUid])

  // Если администратор заблокировал аккаунт — сразу выходим и показываем причину и срок.
  useEffect(() => {
    if (!firebaseUid) return undefined
    return onSnapshot(doc(db, 'users', firebaseUid), (snapshot) => {
      const ban = getActiveBan(snapshot.data())
      if (!ban) return
      setBanNotice(describeBan(ban))
      setActiveTab('Сегодня')
      firebaseSignOut(auth).catch(() => {})
    }, () => {})
  }, [firebaseUid])

  useEffect(() => {
    const unsubscribeAds = onSnapshot(
      query(collection(db, 'ads'), orderBy('date', 'asc')),
      (snapshot) => {
        setAds(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
        setDataLoading(false)
        setDataError('')
      },
      (error) => {
        setDataError(getErrorMessage(error))
        setDataLoading(false)
      },
    )
    const unsubscribeSettings = onSnapshot(doc(db, 'settings', 'public'), (snapshot) => {
      setSupportDetails(snapshot.exists() ? snapshot.data().supportDetails || '' : '')
    }, (error) => setDataError(getErrorMessage(error)))
    const unsubscribeNews = onSnapshot(collection(db, 'news'), (snapshot) => {
      setNewsItems(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
      setNewsError('')
    }, (error) => setNewsError(getErrorMessage(error)))
    return () => {
      unsubscribeAds()
      unsubscribeSettings()
      unsubscribeNews()
    }
  }, [])

  useEffect(() => {
    if (!actingUid || !actingUser) return undefined
    const tripsQuery = query(collection(db, 'trips'), where('clientUid', '==', actingUid))
    const unsubscribeTrips = onSnapshot(tripsQuery, (snapshot) => {
      setTrips(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
    }, (error) => setDataError(getErrorMessage(error)))
    const reviewsQuery = query(collection(db, 'reviews'), where('clientUid', '==', actingUid))
    const unsubscribeReviews = onSnapshot(reviewsQuery, (snapshot) => {
      setReviews(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
    }, (error) => setDataError(getErrorMessage(error)))
    return () => {
      unsubscribeTrips()
      unsubscribeReviews()
    }
  }, [actingUid, actingUser])

  const visibleAds = useMemo(() => {
    let result = [...ads]
    if (activeTab === 'Сегодня') result = result.filter((ad) => ad.date === today)
    if (activeTab === 'По дате') result.sort((a, b) => a.date.localeCompare(b.date))
    if (activeTab === 'Мои Обьявления') {
      result = result.filter((ad) => ad.ownerUid === actingUid)
      if (myAdsFilter === 'upcoming') result = result.filter((ad) => ad.date >= today)
      if (myAdsFilter === 'completed') result = result.filter((ad) => ad.date < today)
    }

    if (selectedOblast && selectedOblast !== OTHER_LOCATION) result = result.filter((ad) => ad.oblast === selectedOblast)
    if (selectedDistrict && selectedDistrict !== OTHER_LOCATION) result = result.filter((ad) => ad.district === selectedDistrict)
    if (selectedSettlement && selectedSettlement !== OTHER_LOCATION) result = result.filter((ad) => ad.to === selectedSettlement)

    if (search.trim()) {
      const needle = search.trim().toLowerCase()
      result = result.filter((ad) =>
        `${ad.from} ${ad.to} ${ad.oblast} ${ad.district} ${ad.car}`.toLowerCase().includes(needle),
      )
    }
    return result
  }, [activeTab, ads, actingUid, myAdsFilter, search, selectedDistrict, selectedOblast, selectedSettlement, today])

  function openAccount() {
    setAuthError('')
    setProfilePhoto('')
    setConfirmationResult(null)
    setPendingProfile(null)
    setPendingFirebaseUser(null)
    setAuthNotice('')
    setAuthStep(firebaseUser ? 'profile' : 'login')
    setAuthMode('login')
    setAuthOpen(true)
  }

  function closeAccountModal() {
    if (firebaseUser && !currentUser) return
    recaptchaVerifier.current?.clear()
    recaptchaVerifier.current = null
    setConfirmationResult(null)
    setPendingProfile(null)
    setPendingFirebaseUser(null)
    setAuthOpen(false)
  }

  async function handleProfilePhoto(event) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    try {
      setProfilePhoto(await compressProfilePhoto(file))
      setAuthError('')
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Не удалось обработать фотографию.')
    }
  }

  async function createUserProfile(user, profile) {
    const accountPhone = getAccountPhone(user)
    const account = {
      uid: user.uid,
      name: profile.name,
      phone: accountPhone || profile.phone || '',
      email: isPhoneEmail(user.email) ? '' : user.email || '',
      authProvider: accountPhone ? 'phone' : 'google',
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
    setActiveTab('Сегодня')
  }

  async function handleRegister(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const phone = formatPhone(String(form.get('phone') || '').trim())
    if (!/^\+996\d{9}$/.test(phone)) {
      setAuthError('Введите действующий номер Кыргызстана в формате +996 XXX XXX XXX.')
      return
    }
    let password = ''
    if (authStep === 'register') {
      password = String(form.get('password') || '')
      if (password.length < 6) {
        setAuthError('Пароль должен быть не короче 6 символов.')
        return
      }
      if (password !== String(form.get('passwordRepeat') || '')) {
        setAuthError('Пароли не совпадают.')
        return
      }
    }
    setAuthError('')
    setAuthBusy(true)
    if (!SMS_AUTH_ENABLED) {
      // Бесплатная регистрация без SMS: аккаунт «номер + пароль» на служебном email номера.
      try {
        const { user } = await createUserWithEmailAndPassword(auth, phoneToEmail(phone), password)
        await finishSignIn(user)
      } catch (error) {
        setAuthError(getErrorMessage(error))
      } finally {
        setAuthBusy(false)
      }
      return
    }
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
      setAuthError(getErrorMessage(error))
    } finally {
      setAuthBusy(false)
    }
  }

  async function handleVerifyCode(event) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('verificationCode') || '').trim()
    if (!code || !confirmationResult || !pendingProfile) {
      setAuthError('Введите код из SMS.')
      return
    }
    setAuthBusy(true)
    setAuthError('')
    try {
      const result = await confirmationResult.confirm(code)
      setConfirmationResult(null)
      recaptchaVerifier.current?.clear()
      recaptchaVerifier.current = null
      if (pendingProfile.password) await setPhonePassword(result.user, pendingProfile.phone, pendingProfile.password)
      await finishSignIn(result.user)
    } catch (error) {
      setAuthError(getErrorMessage(error))
    } finally {
      setAuthBusy(false)
    }
  }

  async function finishSignIn(user) {
    if (isAdminAccount(user)) {
      // Вход/регистрация администратора: без анкеты. Панель открывается по адресу /admin.
      const adminProfile = await ensureAdminProfile(user, takeNextUserNumber)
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
      setActiveTab('Сегодня')
    } else {
      setPendingProfile(null)
      setAuthNotice(authMode === 'login'
        ? 'Аккаунт не найден. Заполните данные ниже, чтобы зарегистрироваться.'
        : '')
      setAuthMode('register')
    }
  }

  async function handleGoogleSignIn() {
    setAuthError('')
    setAuthBusy(true)
    try {
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      const result = await signInWithPopup(auth, provider)
      await finishSignIn(result.user)
    } catch (error) {
      setAuthError(getErrorMessage(error))
    } finally {
      setAuthBusy(false)
    }
  }

  function goToAuthStep(step) {
    setAuthMode(step === 'register' ? 'register' : 'login')
    setAuthError('')
    setAuthNotice('')
    setAuthStep(step)
  }

  async function handlePasswordLogin(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const phone = formatPhone(String(form.get('phone') || '').trim())
    const password = String(form.get('password') || '')
    if (!/^\+996\d{9}$/.test(phone)) {
      setAuthError('Введите номер Кыргызстана в формате +996 XXX XXX XXX.')
      return
    }
    setAuthError('')
    setAuthBusy(true)
    try {
      const result = await signInWithEmailAndPassword(auth, phoneToEmail(phone), password)
      await finishSignIn(result.user)
    } catch (error) {
      setAuthError(getLoginErrorMessage(error))
    } finally {
      setAuthBusy(false)
    }
  }

  async function handleCreateProfile(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') || '').trim()
    const roleChoice = String(form.get('role') || '')
    const user = pendingFirebaseUser || firebaseUser
    if (!user) {
      setAuthError('Сначала войдите через Google или подтвердите номер телефона.')
      setAuthStep('login')
      return
    }
    let contactPhone = ''
    if (!getAccountPhone(user)) {
      contactPhone = formatPhone(String(form.get('contactPhone') || '').trim())
      if (!/^\+996\d{9}$/.test(contactPhone)) {
        setAuthError('Укажите номер телефона для связи в формате +996 XXX XXX XXX.')
        return
      }
    }
    if (!name) {
      setAuthError('Укажите фамилию и имя.')
      return
    }
    if (!['client', 'driver'].includes(roleChoice)) {
      setAuthError('Выберите тип аккаунта.')
      return
    }
    setAuthBusy(true)
    setAuthError('')
    try {
      await createUserProfile(user, { name, role: roleChoice, photo: profilePhoto, phone: contactPhone })
    } catch (error) {
      setAuthError(getErrorMessage(error))
    } finally {
      setAuthBusy(false)
    }
  }

  async function updateProfile(name, photo) {
    const updatedUser = { ...actingUser, name: name.trim(), photo: photo || '' }
    await updateDoc(doc(db, 'users', actingUid), { name: updatedUser.name, photo: updatedUser.photo })
    if (viewAsUser) setViewAsUser(updatedUser)
    else setCurrentUser(updatedUser)
  }

  async function signOut() {
    try {
      await firebaseSignOut(auth)
      setActiveTab('Сегодня')
    } catch (error) {
      setDataError(getErrorMessage(error))
    }
  }

  function navigate(path) {
    if (!isAdminPath(path)) setAdminUnlockedUid(null)
    if (window.location.pathname !== path) window.history.pushState(null, '', path)
    setPathname(path)
    window.scrollTo(0, 0)
  }

  // «Открыть как пользователь»: админ остаётся в своём аккаунте, но сайт показывается
  // от имени выбранного пользователя (его объявления, поездки, профиль). Пароль пользователя не нужен.
  // Панель остаётся открытой, чтобы вернуться в неё без пароля (но действует автоблокировка).
  function startViewAs(user) {
    setViewAsUser({ ...user, id: user.id })
    setSelectedAdId(null)
    setActiveTab(user.role === 'driver' ? 'Мои Обьявления' : 'Сегодня')
    if (window.location.pathname !== '/') window.history.pushState(null, '', '/')
    setPathname('/')
    window.scrollTo(0, 0)
  }

  function leaveViewAs() {
    setViewAsUser(null)
    setActiveTab('Сегодня')
    navigate(ADMIN_PATH)
  }

  async function handleTripRequest(ad) {
    if (!actingUser) {
      setSelectedAdId(null)
      openAccount()
      return false
    }
    if (actingUser.role !== 'client') {
      window.alert('Забронировать поездку может только клиент.')
      return false
    }
    const nextTrip = {
      clientUid: actingUid,
      clientPhone: actingUser.phone,
      driverUid: ad.ownerUid || '',
      driverName: ad.driverName || 'Водитель KR Taxi',
      driverPhone: ad.phone,
      adId: ad.id,
      from: ad.from,
      to: ad.to,
      date: ad.date,
      time: ad.time,
      price: ad.price,
      requestedAt: new Date().toISOString(),
      status: 'Запрос отправлен',
    }
    await addDoc(collection(db, 'trips'), nextTrip)
    return true
  }

  async function handlePhotoChange(event) {
    const input = event.currentTarget
    const files = Array.from(input.files || [])
    const taskId = ++photoTaskId.current
    setFormError('')

    if (!files.length) {
      setPhotoProcessing(false)
      return
    }

    if (photoData.length + files.length > MAX_CAR_PHOTOS) {
      input.value = ''
      setPhotoProcessing(false)
      setFormError(`Можно добавить не более ${MAX_CAR_PHOTOS} фотографий.`)
      return
    }

    input.value = ''
    setPhotoProcessing(true)
    try {
      const compressedPhotos = await Promise.all(files.map(compressCarPhoto))
      if (photoTaskId.current === taskId) {
        setPhotoData((currentPhotos) => [...currentPhotos, ...compressedPhotos])
      }
    } catch (error) {
      if (photoTaskId.current === taskId) {
        setFormError(error instanceof Error ? error.message : 'Не удалось обработать фотографию.')
      }
    } finally {
      if (photoTaskId.current === taskId) setPhotoProcessing(false)
    }
  }

  function resetPhotoForm() {
    photoTaskId.current += 1
    setPhotoData([])
    setPhotoProcessing(false)
    setFormError('')
  }

  function removePhoto(photoIndex) {
    setPhotoData((photos) => photos.filter((_, index) => index !== photoIndex))
    setFormError('')
  }

  function openAddModal() {
    if (!isDriver) {
      openAccount()
      return
    }
    setEditingAd(null)
    setOpenMenuId(null)
    setFormOblast('')
    setFormDistrict('')
    setFormSettlement('')
    resetPhotoForm()
    setModalOpen(true)
  }

  function openEditModal(ad) {
    const knownOblast = Object.prototype.hasOwnProperty.call(locations, ad.oblast)
    const districts = knownOblast ? locations[ad.oblast] : null
    const knownDistrict = districts && Object.prototype.hasOwnProperty.call(districts, ad.district)

    setEditingAd(ad)
    setOpenMenuId(null)
    setFormOblast(knownOblast ? ad.oblast : OTHER_LOCATION)
    setFormDistrict(knownDistrict ? ad.district : OTHER_LOCATION)
    setFormSettlement(knownDistrict && districts[ad.district].includes(ad.to) ? ad.to : OTHER_LOCATION)
    resetPhotoForm()
    setPhotoData(getAdPhotos(ad))
    setModalOpen(true)
  }

  function closeAddModal() {
    resetPhotoForm()
    setModalOpen(false)
    setEditingAd(null)
  }

  async function deleteAd(ad) {
    if (!window.confirm(`Удалить объявление «${ad.car}»?`)) return
    try {
      await deleteDoc(doc(db, 'ads', String(ad.id)))
      setOpenMenuId(null)
      setDataError('')
    } catch (error) {
      setDataError(getErrorMessage(error))
    }
  }

  function changeTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    const updateTheme = () => {
      setTheme(nextTheme)
      localStorage.setItem('krtax-theme', nextTheme)
    }

    if (typeof document.startViewTransition === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(() => flushSync(updateTheme))
      return
    }

    updateTheme()
  }

  function clearDestination() {
    setSelectedOblast('')
    setSelectedDistrict('')
    setSelectedSettlement('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!photoData.length) {
      setFormError(photoProcessing ? 'Дождитесь обработки фотографии.' : 'Добавьте фото автомобиля.')
      return
    }

    const form = new FormData(event.currentTarget)
    const plate = String(form.get('plate') || '').trim()
    if (!plate) {
      setFormError('Укажите государственный номер автомобиля.')
      return
    }
    const phone = formatPhone(String(form.get('phone') || '').trim())
    if (!/^\+996\d{9}$/.test(phone)) {
      setFormError('Укажите действующий номер Кыргызстана в формате +996 XXX XXX XXX.')
      return
    }

    const valueOrCustom = (value, customValue) => value === OTHER_LOCATION ? customValue.trim() : value
    const id = editingAd ? String(editingAd.id) : doc(collection(db, 'ads')).id
    setFormError('')
    setPhotoProcessing(true)
    try {
      // Сжатые фото хранятся прямо в документе объявления (без Firebase Storage).
      const photos = [...photoData]
      const nextAd = {
        id,
        from: form.get('from').trim(),
        to: valueOrCustom(form.get('to'), form.get('customSettlement')),
        oblast: valueOrCustom(form.get('oblast'), form.get('customOblast')),
        district: valueOrCustom(form.get('district'), form.get('customDistrict')),
        seats: Number(form.get('seats')),
        date: form.get('date'),
        time: form.get('time'),
        phone,
        telegram: form.get('telegram').trim().replace(/^@/, ''),
        price: form.get('price').trim(),
        car: form.get('car').trim(),
        plate: plate.toUpperCase(),
        description: form.get('description').trim(),
        photos,
        owner: true,
        ownerPhone: actingUser.phone,
        ownerUid: actingUid,
        driverName: actingUser.name,
        driverPhoto: actingUser.photo || '',
      }
      if (editingAd) {
        await updateDoc(doc(db, 'ads', id), nextAd)
      } else {
        await setDoc(doc(db, 'ads', id), { ...nextAd, createdAt: new Date().toISOString() })
      }
    } catch (error) {
      setFormError(getErrorMessage(error))
      return
    } finally {
      setPhotoProcessing(false)
    }
    closeAddModal()
    setFormOblast('')
    setFormDistrict('')
    setFormSettlement('')
    setOpenMenuId(null)
    setActiveTab('Мои Обьявления')
    setMyAdsFilter('all')
  }

  async function saveReview(trip, { rating, comment }) {
    if (viewAsUser) {
      throw new Error('В режиме просмотра нельзя оставлять отзывы от имени пользователя.')
    }
    if (!firebaseUser || !currentUser || currentUser.role !== 'client') {
      throw new Error('Войти как клиент можно в настройках аккаунта.')
    }

    try {
      await setDoc(doc(db, 'reviews', trip.id), {
        tripId: trip.id,
        clientUid: firebaseUser.uid,
        rating,
        comment,
        createdAt: new Date().toISOString(),
      })
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error })
    }
  }

  const formDistricts = formOblast && formOblast !== OTHER_LOCATION && locations[formOblast]
    ? Object.keys(locations[formOblast])
    : []
  const formSettlements = formOblast && formOblast !== OTHER_LOCATION && formDistrict && formDistrict !== OTHER_LOCATION
    ? locations[formOblast]?.[formDistrict] || []
    : []
  const selectedAd = ads.find((ad) => ad.id === selectedAdId)
  const profileAccount = pendingFirebaseUser || firebaseUser
  const authTitle = {
    login: 'Вход в аккаунт',
    register: 'Регистрация',
    phone: 'Вход по SMS-коду',
    code: 'Подтверждение телефона',
    profile: 'Настройка профиля',
  }[authStep]
  const isListingTab = ['Сегодня', 'По дате', 'Мои Обьявления'].includes(activeTab)
  const navTabs = getNavTabs(role, Boolean(actingUser))
  const navIndex = navTabs.indexOf(activeTab)

  // Смена раздела с направлением анимации (вправо/влево по порядку меню).
  function changeTab(nextTab) {
    const from = navTabs.indexOf(activeTab)
    const to = navTabs.indexOf(nextTab)
    setSlideDirection(from >= 0 && to >= 0 ? Math.sign(to - from) : 0)
    setActiveTab(nextTab)
  }

  const swipe = useSwipeNavigation({
    enabled: navIndex >= 0 && !modalOpen && !authOpen,
    onNext: () => {
      if (navIndex >= 0 && navIndex < navTabs.length - 1) changeTab(navTabs[navIndex + 1])
    },
    onPrev: () => {
      if (navIndex > 0) changeTab(navTabs[navIndex - 1])
    },
  })
  if (!authReady) {
    return <main className="main-content"><p role="status">Подключаем аккаунт Firebase…</p></main>
  }

  if (selectedAd) {
    return (
      <Suspense fallback={<main className="main-content"><p role="status">Загружаем объявление…</p></main>}>
        <AdDetails
          key={selectedAd.id}
          ad={selectedAd}
          photos={getAdPhotos(selectedAd)}
          theme={theme}
          onBack={() => setSelectedAdId(null)}
          onTripRequest={handleTripRequest}
        />
      </Suspense>
    )
  }

  // Служебный адрес /admin: сначала пароль администратора, затем панель.
  if (isAdminPath(pathname)) {
    const adminUnlocked = isAdmin && adminUnlockedUid === firebaseUid
    const loadingProfile = Boolean(adminUnlockedUid) && adminUnlockedUid === firebaseUid && !currentUser
    const loader = <main className="main-content"><p className="firebase-status" role="status">Загружаем админ-панель…</p></main>
    return (
      <div className="app-shell" data-theme={theme}>
        <Suspense fallback={loader}>
          {adminUnlocked ? (
            <main className="main-content">
              <AdminPanel
                ads={ads}
                today={today}
                currentUser={currentUser}
                supportDetails={supportDetails}
                newsItems={newsItems}
                onOpenAd={setSelectedAdId}
                onViewAs={startViewAs}
                onExit={() => navigate('/')}
              />
            </main>
          ) : loadingProfile && profileError ? (
            <main className="main-content">
              <section className="profile-page">
                <h1>Не удалось открыть админ-панель</h1>
                <p className="form-error" role="alert">
                  Firebase не дал загрузить профиль администратора: {profileError}
                </p>
                <p className="account-notice">
                  Чаще всего это значит, что новые правила Firestore не опубликованы. Firebase Console → Firestore Database →
                  Rules → вставьте содержимое файла firestore.rules → Publish. Затем обновите страницу.
                </p>
                <button type="button" className="submit-button" onClick={() => window.location.reload()}>Обновить страницу</button>
              </section>
            </main>
          ) : loadingProfile ? loader : (
            <AdminGate
              firebaseUser={firebaseUser}
              isAdmin={isAdmin}
              notice={adminLockNotice}
              onUnlock={(uid) => {
                setAdminLockNotice('')
                setAdminUnlockedUid(uid)
              }}
              onExit={() => navigate('/')}
            />
          )}
        </Suspense>
      </div>
    )
  }

  return (
    <div id="top" className="app-shell" data-theme={theme}>
      <Header
        activeTab={activeTab}
        onTabChange={changeTab}
        locations={locations}
        ads={ads}
        selectedOblast={selectedOblast}
        selectedDistrict={selectedDistrict}
        selectedSettlement={selectedSettlement}
        onOblastChange={(value) => {
          setSelectedOblast(value)
          setSelectedDistrict('')
          setSelectedSettlement('')
        }}
        onDistrictChange={(value) => {
          setSelectedDistrict(value)
          setSelectedSettlement('')
        }}
        onSettlementChange={setSelectedSettlement}
        onClearDestination={clearDestination}
        theme={theme}
        onThemeToggle={changeTheme}
        role={role}
        user={actingUser}
        onAccountClick={openAccount}
      />

      {viewAsUser && (
        <div className="impersonation-banner" role="status">
          <span>Вы смотрите сайт от имени <b>{viewAsUser.name || 'пользователя'}</b> (режим администратора).</span>
          <button type="button" onClick={leaveViewAs}>Вернуться в админ-панель</button>
        </div>
      )}
      {banNotice && (
        <div className="form-error firebase-error ban-notice" role="alert">
          <span>{banNotice}</span>
          <button type="button" onClick={() => setBanNotice('')} aria-label="Скрыть сообщение">×</button>
        </div>
      )}
      {dataLoading && <p className="firebase-status" role="status">Загружаем данные Firebase…</p>}
      {dataError && <p className="form-error firebase-error" role="alert">{dataError}</p>}

      <main className="main-content" {...swipe.handlers}>
        {navIndex >= 0 && navTabs.length > 1 && (
          <div className={swipeStyles.dots} aria-hidden="true">
            {navTabs.map((tab) => <span key={tab} className={tab === activeTab ? swipeStyles.dotActive : swipeStyles.dot} />)}
          </div>
        )}
        <div ref={swipe.contentRef}>
        <div
          key={activeTab}
          className={[swipeStyles.slide, slideDirection > 0 && swipeStyles.fromRight, slideDirection < 0 && swipeStyles.fromLeft].filter(Boolean).join(' ')}
        >
        {!isListingTab && activeTab === 'История поездок' && actingUser && (
          <section className="history-page">
            <p className="eyebrow">Ваши поездки</p><h1>История поездок</h1>
            {isDriver ? (
              ads.filter((ad) => ad.ownerUid === actingUid && ad.date < today).length
                ? ads.filter((ad) => ad.ownerUid === actingUid && ad.date < today).map((ad) => (
                  <article className="history-card" key={ad.id}><strong>{ad.from} → {ad.to}</strong><span>{ad.date} · {ad.time} · {ad.price}</span><small>{ad.car} · поездка отмечена по дате объявления</small></article>
                ))
                : <div className="empty-state"><h3>Завершённых поездок пока нет</h3><p>История появится после даты опубликованной поездки.</p></div>
            ) : trips.filter((trip) => trip.clientUid === actingUid).length
              ? trips.filter((trip) => trip.clientUid === actingUid).map((trip) => (
                <article className="history-card" key={trip.id}><strong>{trip.from} → {trip.to}</strong><span>{trip.date} · {trip.time} · {trip.price}</span><small>Водитель: {trip.driverName} · {trip.driverPhone} · {trip.status}</small></article>
              ))
              : <div className="empty-state"><h3>История поездок пока пуста</h3><p>Когда вы отправите запрос на бронирование, поездка появится здесь.</p></div>}
          </section>
        )}

        {!isListingTab && activeTab === 'Профиль' && actingUser && (
          <ProfilePage key={actingUid} user={actingUser} onSave={updateProfile} onSignOut={viewAsUser ? leaveViewAs : signOut} />
        )}

        {!isListingTab && activeTab === 'Ваши отзывы' && actingUser && (
          <Suspense fallback={<p className="firebase-status" role="status">Загружаем отзывы…</p>}>
            <ReviewsPage
              user={actingUser}
              trips={trips}
              reviews={reviews}
              today={today}
              onSave={saveReview}
            />
          </Suspense>
        )}

        {isListingTab && <section className="search-panel">
          <div>
            <p className="eyebrow">Поездки по Кыргызстану</p>
            <h1>Найди таксиста рядом</h1>
            <p className="hero-subtitle">Поездки между городами и сёлами Кыргызстана. Выберите маршрут и свяжитесь с водителем напрямую.</p>
          </div>
          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Поиск по городу или марке авто"
            />
          </label>
        </section>}

        {isListingTab && <section className="results-header">
          <div>
            <h2>{activeTab}</h2>
            <p>{visibleAds.length} {visibleAds.length === 1 ? 'объявление' : 'объявлений'}</p>
          </div>
          {(selectedOblast || selectedDistrict || selectedSettlement) && (
            <button type="button" className="clear-filter" onClick={clearDestination}>
              Сбросить маршрут ×
            </button>
          )}
        </section>}

        {isDriver && activeTab === 'Мои Обьявления' && (
          <section className="driver-dashboard" aria-labelledby="driver-dashboard-title">
            <div className="driver-dashboard-header">
              <div>
                <p className="eyebrow">Управление поездками</p>
                <h3 id="driver-dashboard-title">Панель водителя</h3>
              </div>
              <button type="button" className="driver-dashboard-add" onClick={openAddModal}>
                + Добавить поездку
              </button>
            </div>
            <div className="driver-dashboard-stats" aria-label="Сводка объявлений">
              <button
                type="button"
                className={myAdsFilter === 'all' ? 'driver-stat selected' : 'driver-stat'}
                aria-pressed={myAdsFilter === 'all'}
                onClick={() => setMyAdsFilter('all')}
              >
                <span>Все объявления</span>
                <strong>{myAdsStats.total}</strong>
              </button>
              <button
                type="button"
                className={myAdsFilter === 'upcoming' ? 'driver-stat selected' : 'driver-stat'}
                aria-pressed={myAdsFilter === 'upcoming'}
                onClick={() => setMyAdsFilter('upcoming')}
              >
                <span>Предстоящие поездки</span>
                <strong>{myAdsStats.upcoming}</strong>
              </button>
              <button
                type="button"
                className={myAdsFilter === 'completed' ? 'driver-stat selected' : 'driver-stat'}
                aria-pressed={myAdsFilter === 'completed'}
                onClick={() => setMyAdsFilter('completed')}
              >
                <span>Завершённые поездки</span>
                <strong>{myAdsStats.completed}</strong>
              </button>
              <div className="driver-stat driver-stat-summary">
                <span>Мест в предстоящих поездках</span>
                <strong>{myAdsStats.availableSeats}</strong>
              </div>
            </div>
            <div className="driver-booking-notice">
              <strong>Запросы на бронь</strong>
              <p>Пассажиры связываются с вами через WhatsApp или Telegram со страницы поездки. Сайт не сохраняет эти сообщения — проверяйте их в мессенджере.</p>
            </div>
          </section>
        )}

        {isListingTab && <section className="ad-list" aria-live="polite">
          {visibleAds.map((ad) => (
            <article
              className="ad-card"
              key={ad.id}
              role="button"
              tabIndex={0}
              aria-label={`Подробнее о поездке ${ad.from} — ${ad.to}, автомобиль ${ad.car}`}
              onClick={(event) => {
                if (event.target.closest('a, button')) return
                setSelectedAdId(ad.id)
              }}
              onKeyDown={(event) => {
                if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                  event.preventDefault()
                  setSelectedAdId(ad.id)
                }
              }}
            >
              {(ad.ownerUid === actingUid && activeTab === 'Мои Обьявления') && (
                <div className="ad-actions">
                  <button
                    type="button"
                    className="ad-menu-trigger"
                    aria-label={`Действия с объявлением ${ad.car}`}
                    aria-haspopup="menu"
                    aria-expanded={openMenuId === ad.id}
                    onClick={() => setOpenMenuId(openMenuId === ad.id ? null : ad.id)}
                  >
                    ⋮
                  </button>
                  {openMenuId === ad.id && (
                    <div className="ad-menu" role="menu">
                      <button type="button" role="menuitem" onClick={() => openEditModal(ad)}>Изменить</button>
                      <button type="button" role="menuitem" className="delete-action" onClick={() => deleteAd(ad)}>Удалить</button>
                    </div>
                  )}
                </div>
              )}
              {getAdPhotos(ad)[0] && <img className="ad-photo" src={getAdPhotos(ad)[0]} alt={`Автомобиль ${ad.car}`} loading="lazy" />}
              <div className="route">
                <div className="route-point">
                  <span className="route-dot start-dot" />
                  <div><small>Откуда</small><strong>{ad.from}</strong></div>
                </div>
                <div className="route-line" />
                <div className="route-point">
                  <span className="route-dot end-dot" />
                  <div><small>Куда</small><strong>{ad.to}</strong></div>
                </div>
              </div>

              <div className="ad-meta">
                <span>Календарь <b>{ad.date}</b></span>
                <span>Время <b>{ad.time}</b></span>
                <span>Места <b>{ad.seats}</b></span>
              </div>

              <div className="ad-info">
                <div><small>Автомобиль</small><b>{ad.car}</b></div>
                <div className="price">{ad.price}</div>
              </div>
              <a className="call-button" href={`tel:${ad.phone}`}>Позвонить</a>
              <div className="messenger-links" aria-label="Написать водителю">
                <a href={`https://wa.me/${ad.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp</a>
                <a
                  href={ad.telegram ? `https://t.me/${ad.telegram.replace(/^@/, '')}` : `https://t.me/+${ad.phone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Telegram
                </a>
              </div>
            </article>
          ))}

          {visibleAds.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2M8.5 11h5" /></svg>
              </div>
              <h3>Подходящих объявлений нет</h3>
              <p>Измените область, район или добавьте новое объявление.</p>
            </div>
          )}
        </section>}

        {activeTab === 'Сегодня' && <NewsFeed items={newsItems} error={newsError} />}
        </div>
        </div>
      </main>

      {isDriver && isListingTab && <button type="button" className="add-button" onClick={openAddModal}>
        <span>+</span> Добавить
      </button>}

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={closeAddModal}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="add-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <p className="eyebrow">{editingAd ? 'Редактирование объявления' : 'Новое объявление'}</p>
                <h2 id="add-title">{editingAd ? 'Изменить поездку' : 'Добавить поездку'}</h2>
              </div>
              <button type="button" className="close-button" onClick={closeAddModal} aria-label="Закрыть">×</button>
            </div>
            <form className="ad-form" onSubmit={handleSubmit}>
              <label>Откуда<input name="from" required defaultValue={editingAd?.from || ''} placeholder="Например: Бишкек" /></label>
              <label>
                Область
                <select name="oblast" required value={formOblast} onChange={(event) => {
                  setFormOblast(event.target.value)
                  setFormDistrict('')
                  setFormSettlement('')
                }}>
                  <option value="" disabled>Выберите область</option>
                  {Object.keys(locations).map((oblast) => <option key={oblast} value={oblast}>{oblast}</option>)}
                  <option value={OTHER_LOCATION}>Другое…</option>
                </select>
              </label>
              {formOblast === OTHER_LOCATION && <label>Своя область<input name="customOblast" required defaultValue={editingAd?.oblast || ''} placeholder="Введите область" /></label>}
              <label>
                Район
                <select name="district" required value={formDistrict} onChange={(event) => {
                  setFormDistrict(event.target.value)
                  setFormSettlement('')
                }} disabled={!formOblast}>
                  <option value="" disabled>Выберите район</option>
                  {formDistricts.map((district) => <option key={district} value={district}>{district}</option>)}
                  <option value={OTHER_LOCATION}>Другое…</option>
                </select>
              </label>
              {formDistrict === OTHER_LOCATION && <label>Свой район<input name="customDistrict" required defaultValue={editingAd?.district || ''} placeholder="Введите район" /></label>}
              <label>
                Куда ехать
                <select name="to" required value={formSettlement} onChange={(event) => setFormSettlement(event.target.value)} disabled={!formDistrict}>
                  <option value="" disabled>Выберите населённый пункт</option>
                  {formSettlements.map((place) => <option key={place} value={place}>{place}</option>)}
                  <option value={OTHER_LOCATION}>Другое…</option>
                </select>
              </label>
              {formSettlement === OTHER_LOCATION && <label>Свой город / село<input name="customSettlement" required defaultValue={editingAd?.to || ''} placeholder="Введите населённый пункт" /></label>}
              <label>Дата<input name="date" type="date" required defaultValue={editingAd?.date || today} /></label>
              <label>Время<input name="time" type="time" required defaultValue={editingAd?.time || '09:00'} /></label>
              <label>Свободные места<input name="seats" type="number" required min="1" max="8" defaultValue={editingAd?.seats ?? 3} /></label>
              <label>Цена<input name="price" required defaultValue={editingAd?.price || ''} placeholder="Например: 1000 сом" /></label>
              <label>Автомобиль<input name="car" required defaultValue={editingAd?.car || ''} placeholder="Марка и модель" /></label>
              <label>Государственный номер<input name="plate" required defaultValue={editingAd?.plate || ''} placeholder="Например: 01 KG 123 ABC" /></label>
              <label className="ad-description-field">Дополнительно об автомобиле<textarea name="description" rows="3" defaultValue={editingAd?.description || ''} placeholder="Комплектация, удобства, багаж и другие детали" /></label>
              <label className="photo-upload-label">
                Фотографии автомобиля
                <input
                  name="photos"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  required={!photoData.length}
                  disabled={photoProcessing || photoData.length >= MAX_CAR_PHOTOS}
                  onChange={handlePhotoChange}
                />
                <span className="photo-hint">Обязательно · от 1 до {MAX_CAR_PHOTOS} фото · JPG, PNG или WebP · до 10 МБ каждое</span>
              </label>
              {photoData.length > 0 && (
                <div className="photo-gallery-preview" aria-label="Выбранные фотографии автомобиля">
                  {photoData.map((photo, index) => (
                    <div className="photo-preview-item" key={`${editingAd?.id || 'new'}-photo-${index}`}>
                      <img src={photo} alt={`Предпросмотр фотографии ${index + 1}`} />
                      <button
                        type="button"
                        aria-label={`Удалить фотографию ${index + 1}`}
                        disabled={photoProcessing}
                        onClick={() => removePhoto(index)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <p className="photo-gallery-count">{photoData.length} из {MAX_CAR_PHOTOS} фотографий выбрано</p>
                </div>
              )}
              {photoProcessing && <p className="photo-status" role="status">Обрабатываем фотографию…</p>}
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <label>Телефон<input name="phone" required readOnly value={actingUser.phone} aria-describedby="driver-phone-note" /></label>
              <span id="driver-phone-note" className="photo-hint">Номер профиля водителя автоматически указан в объявлении.</span>
              <label>Telegram (необязательно)<input name="telegram" defaultValue={editingAd?.telegram || ''} placeholder="@username" /></label>
              <button type="submit" className="submit-button" disabled={photoProcessing}>
                {photoProcessing ? 'Обрабатываем фото…' : editingAd ? 'Сохранить изменения' : 'Опубликовать объявление'}
              </button>
            </form>
          </section>
        </div>
      )}
      {authOpen && (
        <div className="modal-backdrop" onMouseDown={closeAccountModal}>
          <section className="modal account-modal" role="dialog" aria-modal="true" aria-labelledby="account-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div><p className="eyebrow">KR Taxi</p><h2 id="account-title">{authTitle}</h2></div>
              <button type="button" className="close-button" onClick={closeAccountModal} disabled={Boolean(firebaseUser && !currentUser)} aria-label="Закрыть">×</button>
            </div>
            <form
              className="account-form"
              onSubmit={{
                login: handlePasswordLogin,
                register: handleRegister,
                phone: handleRegister,
                code: handleVerifyCode,
              }[authStep] || handleCreateProfile}
            >
              {authStep === 'login' ? (
                <>
                  {authNotice && <p className="account-notice auth-notice-highlight">{authNotice}</p>}
                  <label>Номер телефона<PhoneInput name="phone" /></label>
                  <PasswordField name="password" label="Пароль" autoComplete="current-password" />
                  {SMS_AUTH_ENABLED ? (
                    <button type="button" className={authStyles.forgot} onClick={() => goToAuthStep('phone')}>
                      Забыли пароль? Войти по SMS-коду
                    </button>
                  ) : (
                    <p className="account-notice">Забыли пароль? Напишите в поддержку сайта (контакты внизу страницы).</p>
                  )}
                </>
              ) : authStep === 'register' ? (
                <>
                  <label>Номер телефона<PhoneInput name="phone" /></label>
                  <PasswordField name="password" label="Придумайте пароль" autoComplete="new-password" />
                  <PasswordField name="passwordRepeat" label="Повторите пароль" autoComplete="new-password" />
                  <p className="account-notice">
                    {SMS_AUTH_ENABLED
                      ? 'Мы отправим SMS-код, чтобы подтвердить, что номер ваш. Дальше вы будете входить по номеру и паролю.'
                      : 'Дальше вы будете входить по этому номеру и паролю. Запомните пароль.'}
                  </p>
                </>
              ) : authStep === 'phone' ? (
                <>
                  <label>Номер телефона<PhoneInput name="phone" /></label>
                  <p className="account-notice">Мы отправим одноразовый SMS-код для входа.</p>
                </>
              ) : authStep === 'code' ? (
                <>
                  <p>Введите код из SMS, отправленного на {pendingProfile?.phone}.</p>
                  <label>Код подтверждения
                    <input name="verificationCode" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength="6" required />
                  </label>
                  <button type="button" className="sign-out-button" onClick={() => {
                    recaptchaVerifier.current?.clear()
                    recaptchaVerifier.current = null
                    setConfirmationResult(null)
                    goToAuthStep(pendingProfile?.password ? 'register' : 'phone')
                    setPendingProfile(null)
                  }}>Изменить номер</button>
                </>
              ) : (
                <>
                  {authNotice && <p className="account-notice auth-notice-highlight">{authNotice}</p>}
                  <label>Фамилия и имя<input name="name" required placeholder="Например: Айбек Осмонов" defaultValue={profileAccount?.displayName || ''} /></label>
                  {getAccountPhone(profileAccount) ? (
                    <label>Номер телефона<input value={getAccountPhone(profileAccount)} readOnly /></label>
                  ) : (
                    <>
                      <label>Gmail<input value={profileAccount?.email || ''} readOnly /></label>
                      <label>Телефон для связи<PhoneInput name="contactPhone" /></label>
                    </>
                  )}
                  <label>Тип аккаунта
                    <select name="role" required defaultValue="client">
                      <option value="client">Клиент / обычный пользователь</option>
                      <option value="driver">Водитель</option>
                    </select>
                  </label>
                  <label className="photo-upload-label">Фото профиля (необязательно)
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleProfilePhoto} />
                  </label>
                  {profilePhoto && <img className="account-photo-preview" src={profilePhoto} alt="Фото профиля" />}
                </>
              )}
              {authError && <p className="form-error" role="alert">{authError}</p>}
              <div id="recaptcha-container" />
              <button type="submit" className="submit-button" disabled={authBusy}>
                {authBusy ? 'Подождите…' : {
                  login: 'Войти',
                  register: SMS_AUTH_ENABLED ? 'Получить SMS-код' : 'Зарегистрироваться',
                  phone: 'Отправить SMS-код',
                  code: 'Подтвердить код',
                }[authStep] || 'Создать профиль'}
              </button>

              {['login', 'register', 'phone'].includes(authStep) && (
                <div className={authStyles.links}>
                  <button type="button" className={authStyles.link} onClick={handleGoogleSignIn} disabled={authBusy}>
                    <svg aria-hidden="true" viewBox="0 0 48 48" width="16" height="16">
                      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
                    </svg>
                    {authStep === 'register' ? 'Регистрация через Gmail' : 'Войти через Gmail'}
                  </button>
                  <span className={authStyles.separator} aria-hidden="true">·</span>
                  {authStep === 'register' ? (
                    <button type="button" className={authStyles.link} onClick={() => goToAuthStep('login')}>Уже есть аккаунт? Войти</button>
                  ) : (
                    <button type="button" className={authStyles.link} onClick={() => goToAuthStep('register')}>Зарегистрироваться</button>
                  )}
                </div>
              )}
              {authStep === 'phone' && (
                <button type="button" className={authStyles.forgot} onClick={() => goToAuthStep('login')}>← Войти по номеру и паролю</button>
              )}
            </form>
          </section>
        </div>
      )}
      <Suspense fallback={null}>
        <AiChat
          user={currentUser}
          theme={theme}
          raised={isDriver && isListingTab}
          onLogin={openAccount}
        />
      </Suspense>
      <Footer
        supportDetails={supportDetails}
        user={actingUser}
        onNavigate={setActiveTab}
        onOpenAccount={openAccount}
      />
    </div>
  )
}

export default App
