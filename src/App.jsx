import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { GoogleAuthProvider, RecaptchaVerifier, onAuthStateChanged, signInWithPhoneNumber, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth'
import { addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, runTransaction, setDoc, updateDoc, where } from 'firebase/firestore'
import { getDownloadURL, ref, uploadString } from 'firebase/storage'
import AdDetails from './AdDetails.jsx'
import Header from './widgets/Header/Header.jsx'
import Footer from './widgets/Footer/Footer.jsx'
import { NewsFeed, NewsManagement } from './widgets/News/News.jsx'
import ReviewsPage from './widgets/Reviews/Reviews.jsx'
import { auth, db, storage } from './firebase.jsx'
import './App.css'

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
  },
  'Иссык-Кульская область': {
    'Иссык-Кульский район': ['Чолпон-Ата', 'Бостери', 'Тамчы'],
    'Тюпский район': ['Тюп', 'Каракол'],
    'Тонский район': ['Боконбаево', 'Каджи-Сай'],
    'Жети-Огузский район': ['Кызыл-Суу', 'Барскоон'],
  },
  'Нарынская область': {
    'Нарынский район': ['Нарын', 'Джаны-Талап'],
    'Ак-Талинский район': ['Баетово', 'Жаны-Талаа'],
    'Ат-Башынский район': ['Ат-Башы', 'Кош-Дебе'],
    'Жумгалский район': ['Чаек', 'Кочкорка'],
  },
  'Ошская область': {
    'Кара-Суйский район': ['Кара-Суу', 'Нурлат'],
    'Ноокатский район': ['Ноокат', 'Жаны-Ноокат'],
    'Кара-Кулжинский район': ['Кара-Кульжа', 'Янгы-Арык'],
    'Алайский район': ['Гульча', 'Курумдык'],
  },
  'Таласская область': {
    'Таласский район': ['Талас', 'Манас'],
    'Бакай-Атинский район': ['Бакай-Ата', 'Оогон-Талас'],
    'Айтматовский район': ['Кызыл-Адыр', 'Шекер'],
  },
  'Чуйская область': {
    'Сокулукский район': ['Сокулук', 'Шопоков', 'Кант'],
    'Аламудунский район': ['Лебединовка', 'Ленинское'],
    'Ысык-Атинский район': ['Камышановка', 'Токмок'],
    'Жайылский район': ['Кара-Балта', 'Каинды'],
  },
}

const OTHER_LOCATION = '__other__'
const MAX_CAR_PHOTO_FILE_SIZE = 10 * 1024 * 1024
const MAX_STORED_PHOTO_LENGTH = 550_000
const MAX_CAR_PHOTOS = 5

function getAdPhotos(ad) {
  if (Array.isArray(ad.photos)) return ad.photos.filter((photo) => typeof photo === 'string')
  return ad.photo ? [ad.photo] : []
}

const ADMIN_USER_NUMBER = 1
const MAX_USER_NUMBER = 9999999

function formatUserId(userNumber) {
  return Number.isInteger(userNumber) ? String(userNumber).padStart(7, '0') : '—'
}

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

function formatPhone(phone) {
  const digits = phone.replace(/\D/g, '')
  return digits.startsWith('996') ? `+${digits}` : `+996${digits}`
}

function getErrorMessage(error) {
  if (error?.code === 'auth/invalid-phone-number') return 'Проверьте номер телефона.'
  if (error?.code === 'auth/too-many-requests') return 'Слишком много попыток. Попробуйте позже.'
  if (error?.code === 'auth/invalid-verification-code') return 'Неверный код подтверждения.'
  if (error?.code === 'auth/code-expired') return 'Срок действия кода истёк. Запросите новый код.'
  if (error?.code === 'auth/popup-closed-by-user' || error?.code === 'auth/cancelled-popup-request') return 'Окно входа через Google было закрыто.'
  if (error?.code === 'auth/popup-blocked') return 'Браузер заблокировал окно Google. Разрешите всплывающие окна и попробуйте снова.'
  if (error?.code === 'auth/operation-not-allowed') return 'Этот способ входа не включён в Firebase Console (Authentication → Sign-in method).'
  if (error?.code === 'auth/account-exists-with-different-credential') return 'Аккаунт с этим email уже существует с другим способом входа.'
  if (error?.code === 'permission-denied' || error?.code === 'storage/unauthorized') {
    return 'Firebase отклонил операцию. Проверьте правила Firestore и Storage из файлов проекта.'
  }
  return error instanceof Error ? error.message : 'Не удалось выполнить операцию.'
}

async function uploadPhoto(photo, path) {
  if (!photo.startsWith('data:')) return photo
  const photoRef = ref(storage, path)
  await uploadString(photoRef, photo, 'data_url')
  return getDownloadURL(photoRef)
}

async function compressCarPhoto(file) {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Выберите фото в формате JPG, PNG или WebP.')
  }
  if (file.size > MAX_CAR_PHOTO_FILE_SIZE) {
    throw new Error('Размер фотографии не должен превышать 10 МБ.')
  }
  if (typeof createImageBitmap !== 'function') {
    throw new Error('Этот браузер не поддерживает обработку фотографий.')
  }

  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Браузер не смог обработать фотографию.')

    for (const maxDimension of [1280, 960, 720, 540]) {
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.round(bitmap.width * scale)
      canvas.height = Math.round(bitmap.height * scale)
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

      for (const quality of [0.78, 0.62, 0.48]) {
        const compressedPhoto = canvas.toDataURL('image/jpeg', quality)
        if (compressedPhoto.length <= MAX_STORED_PHOTO_LENGTH) return compressedPhoto
      }
    }

    throw new Error('Фото слишком большое. Выберите более компактный файл.')
  } finally {
    bitmap.close()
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
      setPhoto(await compressCarPhoto(file))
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
        <label>ID пользователя<input value={formatUserId(user.userNumber)} readOnly /></label>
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
  const [users, setUsers] = useState([])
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
  const [authStep, setAuthStep] = useState('choice')
  const [authMode, setAuthMode] = useState('login')
  const [authNotice, setAuthNotice] = useState('')
  const [confirmationResult, setConfirmationResult] = useState(null)
  const [pendingProfile, setPendingProfile] = useState(null)
  const [pendingFirebaseUser, setPendingFirebaseUser] = useState(null)
  const [authBusy, setAuthBusy] = useState(false)
  const recaptchaVerifier = useRef(null)
  const [supportDetails, setSupportDetails] = useState('')
  const [supportSaveError, setSupportSaveError] = useState('')
  const [supportSaving, setSupportSaving] = useState(false)
  const photoTaskId = useRef(0)
  const [theme, setTheme] = useState(() => localStorage.getItem('krtax-theme') || 'light')
  const role = currentUser?.role || 'guest'
  const isAdmin = role === 'admin'
  const isDriver = role === 'driver'
  const firebaseUid = firebaseUser?.uid
  const currentDate = new Date()
  const today = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`
  const myAdsStats = useMemo(() => {
    const ownedAds = ads.filter((ad) => ad.ownerUid === firebaseUid)
    const upcomingAds = ownedAds.filter((ad) => ad.date >= today)
    return {
      total: ownedAds.length,
      upcoming: upcomingAds.length,
      completed: ownedAds.length - upcomingAds.length,
      availableSeats: upcomingAds.reduce((total, ad) => total + (Number(ad.seats) || 0), 0),
    }
  }, [ads, firebaseUid, today])

  useEffect(() => {
    let requestId = 0
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const currentRequestId = ++requestId
      setFirebaseUser(user)
      if (!user) {
        setCurrentUser(null)
        setUsers([])
        setTrips([])
        setReviews([])
        setAuthReady(true)
        return
      }

      try {
        const profile = await getDoc(doc(db, 'users', user.uid))
        if (currentRequestId !== requestId) return
        if (profile.exists()) {
          setCurrentUser(await ensureUserNumber(user.uid, { ...profile.data(), id: user.uid }))
          setAuthOpen(false)
        } else {
          setCurrentUser(null)
          setUsers([])
          setTrips([])
          setAuthOpen(true)
          setAuthStep('profile')
          setAuthMode('register')
        }
      } catch (error) {
        if (currentRequestId === requestId) {
          setDataError(getErrorMessage(error))
          setCurrentUser(null)
        }
      } finally {
        if (currentRequestId === requestId) setAuthReady(true)
      }
    })
    return unsubscribe
  }, [])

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
    if (!firebaseUser || !currentUser) return undefined
    const unsubscribeUsers = isAdmin
      ? onSnapshot(collection(db, 'users'), (snapshot) => {
        setUsers(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
      }, (error) => setDataError(getErrorMessage(error)))
      : () => {}
    const tripsQuery = isAdmin
      ? collection(db, 'trips')
      : query(collection(db, 'trips'), where('clientUid', '==', firebaseUser.uid))
    const unsubscribeTrips = onSnapshot(tripsQuery, (snapshot) => {
      setTrips(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
    }, (error) => setDataError(getErrorMessage(error)))
    const reviewsQuery = query(collection(db, 'reviews'), where('clientUid', '==', firebaseUser.uid))
    const unsubscribeReviews = onSnapshot(reviewsQuery, (snapshot) => {
      setReviews(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
    }, (error) => setDataError(getErrorMessage(error)))
    return () => {
      unsubscribeUsers()
      unsubscribeTrips()
      unsubscribeReviews()
    }
  }, [currentUser, firebaseUser, isAdmin])

  const visibleAds = useMemo(() => {
    let result = [...ads]
    if (activeTab === 'Сегодня') result = result.filter((ad) => ad.date === today)
    if (activeTab === 'По дате') result.sort((a, b) => a.date.localeCompare(b.date))
    if (activeTab === 'Мои Обьявления') {
      result = result.filter((ad) => ad.ownerUid === firebaseUid)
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
  }, [activeTab, ads, firebaseUid, myAdsFilter, search, selectedDistrict, selectedOblast, selectedSettlement, today])

  function openAccount() {
    setAuthError('')
    setProfilePhoto('')
    setConfirmationResult(null)
    setPendingProfile(null)
    setPendingFirebaseUser(null)
    setAuthNotice('')
    setAuthStep(firebaseUser ? 'profile' : 'choice')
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
      setProfilePhoto(await compressCarPhoto(file))
      setAuthError('')
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Не удалось обработать фотографию.')
    }
  }

  async function createUserProfile(user, profile) {
    const photo = profile.photo
      ? await uploadPhoto(profile.photo, `profilePhotos/${user.uid}/${Date.now()}.jpg`)
      : ''
    const account = {
      uid: user.uid,
      name: profile.name,
      phone: user.phoneNumber || profile.phone || '',
      email: user.email || '',
      authProvider: user.phoneNumber ? 'phone' : 'google',
      role: profile.role,
      photo,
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
    setAuthError('')
    setAuthBusy(true)
    try {
      setPendingProfile({ phone })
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
      await finishSignIn(result.user)
    } catch (error) {
      setAuthError(getErrorMessage(error))
    } finally {
      setAuthBusy(false)
    }
  }

  async function finishSignIn(user) {
    setPendingFirebaseUser(user)
    setAuthStep('profile')
    const existingProfile = await getDoc(doc(db, 'users', user.uid))
    if (existingProfile.exists()) {
      setCurrentUser(await ensureUserNumber(user.uid, { ...existingProfile.data(), id: user.uid }))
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

  function chooseAuthMode(mode) {
    setAuthMode(mode)
    setAuthError('')
    setAuthNotice('')
    setAuthStep('method')
  }

  async function handleCreateProfile(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') || '').trim()
    const roleChoice = String(form.get('role') || '')
    const user = pendingFirebaseUser || firebaseUser
    if (!user) {
      setAuthError('Сначала войдите через Google или подтвердите номер телефона.')
      setAuthStep('method')
      return
    }
    let contactPhone = ''
    if (!user.phoneNumber) {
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
    const storedPhoto = photo ? await uploadPhoto(photo, `profilePhotos/${firebaseUser.uid}/${Date.now()}.jpg`) : ''
    const updatedUser = { ...currentUser, name: name.trim(), photo: storedPhoto }
    await updateDoc(doc(db, 'users', firebaseUser.uid), { name: updatedUser.name, photo: storedPhoto })
    setCurrentUser(updatedUser)
  }

  async function signOut() {
    try {
      await firebaseSignOut(auth)
      setActiveTab('Сегодня')
    } catch (error) {
      setDataError(getErrorMessage(error))
    }
  }

  async function handleTripRequest(ad) {
    if (!currentUser) {
      setSelectedAdId(null)
      openAccount()
      return false
    }
    if (currentUser.role !== 'client') {
      window.alert('Забронировать поездку может только клиент.')
      return false
    }
    const nextTrip = {
      clientUid: firebaseUser.uid,
      clientPhone: currentUser.phone,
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
      const photos = await Promise.all(photoData.map((photo, index) => (
        uploadPhoto(photo, `adPhotos/${firebaseUser.uid}/${id}/${Date.now()}-${index}.jpg`)
      )))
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
        ownerPhone: currentUser.phone,
        ownerUid: firebaseUser.uid,
        driverName: currentUser.name,
        driverPhoto: currentUser.photo,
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

  async function saveSupportDetails() {
    setSupportSaving(true)
    setSupportSaveError('')
    try {
      await setDoc(doc(db, 'settings', 'public'), { supportDetails }, { merge: true })
    } catch (error) {
      setSupportSaveError(getErrorMessage(error))
    } finally {
      setSupportSaving(false)
    }
  }

  async function saveNewsItem(newsItem, id) {
    try {
      const timestamp = new Date().toISOString()
      const newsRef = id ? doc(db, 'news', id) : doc(collection(db, 'news'))
      const imageStoragePath = newsItem.image?.startsWith('data:')
        ? `newsPhotos/${firebaseUid}/${newsRef.id}/cover.jpg`
        : newsItem.imageStoragePath || ''
      const image = await uploadPhoto(newsItem.image || '', imageStoragePath)
      const savedNews = { ...newsItem, image, imageStoragePath }
      if (id) {
        await updateDoc(newsRef, { ...savedNews, updatedAt: timestamp })
      } else {
        await setDoc(newsRef, { ...savedNews, createdAt: timestamp, updatedAt: timestamp })
      }
      setNewsError('')
    } catch (error) {
      const message = getErrorMessage(error)
      setNewsError(message)
      throw new Error(message, { cause: error })
    }
  }

  async function saveReview(trip, { rating, comment }) {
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

  async function deleteNewsItem(id) {
    try {
      await deleteDoc(doc(db, 'news', id))
      setNewsError('')
    } catch (error) {
      const message = getErrorMessage(error)
      setNewsError(message)
      throw new Error(message, { cause: error })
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
    choice: 'Аккаунт и данные',
    method: authMode === 'login' ? 'Вход в аккаунт' : 'Регистрация',
    phone: authMode === 'login' ? 'Вход по номеру' : 'Регистрация по номеру',
    code: 'Подтверждение телефона',
    profile: 'Настройка профиля',
  }[authStep]
  const isListingTab = ['Сегодня', 'По дате', 'Мои Обьявления'].includes(activeTab)
  const monthStats = Array.from({ length: 6 }, (_, index) => {
    const date = new Date()
    date.setDate(1)
    date.setMonth(date.getMonth() - (5 - index))
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    return {
      label: date.toLocaleDateString('ru-RU', { month: 'short' }),
      clients: users.filter((user) => user.role === 'client' && String(user.registeredAt || '').startsWith(key)).length,
      drivers: users.filter((user) => user.role === 'driver' && String(user.registeredAt || '').startsWith(key)).length,
      trips: trips.filter((trip) => String(trip.requestedAt || '').startsWith(key)).length,
    }
  })
  const weekdayStats = Array.from({ length: 7 }, (_, day) => ({
    label: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][day],
    value: ads.filter((ad) => new Date(`${ad.date}T${ad.time || '00:00'}`).getDay() === day).length,
  }))
  const hourStats = Array.from({ length: 24 }, (_, hour) => ({
    label: `${String(hour).padStart(2, '0')}:00`,
    value: ads.filter((ad) => Number(String(ad.time || '00:00').slice(0, 2)) === hour).length,
  }))

  if (!authReady) {
    return <main className="main-content"><p role="status">Подключаем аккаунт Firebase…</p></main>
  }

  if (selectedAd) {
    return (
      <AdDetails
        key={selectedAd.id}
        ad={selectedAd}
        photos={getAdPhotos(selectedAd)}
        theme={theme}
        onBack={() => setSelectedAdId(null)}
        onTripRequest={handleTripRequest}
      />
    )
  }

  return (
    <div id="top" className="app-shell" data-theme={theme}>
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        locations={locations}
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
        user={currentUser}
        onAccountClick={openAccount}
      />

      {dataLoading && <p className="firebase-status" role="status">Загружаем данные Firebase…</p>}
      {dataError && <p className="form-error firebase-error" role="alert">{dataError}</p>}

      <main className="main-content">
        {!isListingTab && activeTab === 'Админ-панель' && isAdmin && (
          <section className="admin-dashboard">
            <header className="section-title">
              <div><p className="eyebrow">Управление KR Taxi</p><h1>Панель администратора</h1></div>
              <span className="admin-local-note">Общие данные Firebase</span>
            </header>
            <div className="admin-metrics">
              <article><span>Пользователи</span><strong>{users.length}</strong><small>учётных записей</small></article>
              <article><span>Водители</span><strong>{users.filter((user) => user.role === 'driver').length}</strong><small>зарегистрировано</small></article>
              <article><span>Клиенты</span><strong>{users.filter((user) => user.role === 'client').length}</strong><small>зарегистрировано</small></article>
              <article><span>Запросы на поездки</span><strong>{trips.length}</strong><small>по истории бронирований</small></article>
            </div>
            <div className="admin-chart-grid">
              <section className="admin-chart">
                <h2>Рост клиентов, водителей и запросов</h2>
                <div className="chart-months">
                  {monthStats.map((month) => <div key={month.label} className="chart-month">
                    <div className="chart-bars">
                      <span title={`${month.clients} клиентов`} style={{ height: `${Math.max(4, month.clients * 18)}px` }} />
                      <span title={`${month.drivers} водителей`} style={{ height: `${Math.max(4, month.drivers * 18)}px` }} />
                      <span title={`${month.trips} запросов`} style={{ height: `${Math.max(4, month.trips * 18)}px` }} />
                    </div><small>{month.label}</small>
                  </div>)}
                </div>
                <p className="chart-legend"><span>Клиенты</span><span>Водители</span><span>Запросы поездок</span></p>
              </section>
              <section className="admin-chart">
                <h2>Объявления по дням недели</h2>
                <div className="chart-columns">
                  {weekdayStats.map((day) => <div className="chart-column" key={day.label}>
                    <strong>{day.value}</strong><span style={{ height: `${Math.max(5, day.value * 18)}px` }} /><small>{day.label}</small>
                  </div>)}
                </div>
              </section>
              <section className="admin-chart admin-hour-chart">
                <h2>Расписание объявлений по часу отправления</h2>
                <div className="hour-chart" aria-label="Количество объявлений на каждый час">
                  {hourStats.map((hour) => <div key={hour.label} title={`${hour.label}: ${hour.value} поездок`} style={{ height: `${Math.max(4, hour.value * 16)}px` }} />)}
                </div>
                <div className="hour-labels"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span></div>
                <p className="chart-caption">Столбцы показывают каждый час суток; подписи ниже — дни и часы. В графике учитываются даты и время отправления из объявлений, запросы на бронирование считаются отдельно.</p>
              </section>
            </div>
            <section className="admin-moderation">
              <div className="admin-section-heading"><div><p className="eyebrow">Модерация</p><h2>Все объявления <span>{ads.length}</span></h2></div></div>
              {ads.length ? ads.map((ad) => <article className="moderation-row" key={ad.id}>
                <div><strong>{ad.from} → {ad.to}</strong><small>{ad.car} · {ad.date} в {ad.time} · {ad.phone}</small></div>
                <button type="button" className="moderation-delete" onClick={() => deleteAd(ad)}>Удалить</button>
              </article>) : <p className="chart-caption">Объявлений пока нет.</p>}
            </section>
            <section className="admin-support-settings">
              <label>Реквизиты для поддержки (будут видны посетителям)
                <textarea rows="2" value={supportDetails} onChange={(event) => {
                  setSupportDetails(event.target.value)
                }} placeholder="Название банка и номер счёта / карты" />
              </label>
              {supportSaveError && <p className="form-error" role="alert">{supportSaveError}</p>}
              <button type="button" className="submit-button" onClick={saveSupportDetails} disabled={supportSaving}>
                {supportSaving ? 'Сохраняем…' : 'Сохранить реквизиты'}
              </button>
            </section>
            <NewsManagement
              items={newsItems}
              today={today}
              onSave={saveNewsItem}
              onDelete={deleteNewsItem}
              compressPhoto={compressCarPhoto}
            />
          </section>
        )}

        {!isListingTab && activeTab === 'История поездок' && currentUser && (
          <section className="history-page">
            <p className="eyebrow">Ваши поездки</p><h1>История поездок</h1>
            {isDriver ? (
              ads.filter((ad) => ad.ownerUid === firebaseUser.uid && ad.date < today).length
                ? ads.filter((ad) => ad.ownerUid === firebaseUser.uid && ad.date < today).map((ad) => (
                  <article className="history-card" key={ad.id}><strong>{ad.from} → {ad.to}</strong><span>{ad.date} · {ad.time} · {ad.price}</span><small>{ad.car} · поездка отмечена по дате объявления</small></article>
                ))
                : <div className="empty-state"><h3>Завершённых поездок пока нет</h3><p>История появится после даты опубликованной поездки.</p></div>
            ) : trips.filter((trip) => trip.clientUid === firebaseUser.uid).length
              ? trips.filter((trip) => trip.clientUid === firebaseUser.uid).map((trip) => (
                <article className="history-card" key={trip.id}><strong>{trip.from} → {trip.to}</strong><span>{trip.date} · {trip.time} · {trip.price}</span><small>Водитель: {trip.driverName} · {trip.driverPhone} · {trip.status}</small></article>
              ))
              : <div className="empty-state"><h3>История поездок пока пуста</h3><p>Когда вы отправите запрос на бронирование, поездка появится здесь.</p></div>}
          </section>
        )}

        {!isListingTab && activeTab === 'Профиль' && currentUser && (
          <ProfilePage user={currentUser} onSave={updateProfile} onSignOut={signOut} />
        )}

        {!isListingTab && activeTab === 'Ваши отзывы' && currentUser && (
          <ReviewsPage
            user={currentUser}
            trips={trips}
            reviews={reviews}
            today={today}
            onSave={saveReview}
          />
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
              {(ad.ownerUid === firebaseUser?.uid && activeTab === 'Мои Обьявления') && (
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
              <label>Телефон<input name="phone" required readOnly value={currentUser.phone} aria-describedby="driver-phone-note" /></label>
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
            {authStep === 'choice' ? (
              <div className="account-form auth-choice">
                <p className="account-notice">У вас уже есть аккаунт KR Taxi?</p>
                <button type="button" className="submit-button" onClick={() => chooseAuthMode('login')}>Войти в аккаунт</button>
                <button type="button" className="auth-secondary-button" onClick={() => chooseAuthMode('register')}>Зарегистрироваться</button>
              </div>
            ) : authStep === 'method' ? (
              <div className="account-form auth-choice">
                <p className="account-notice">{authMode === 'login' ? 'Выберите, как вы входили раньше:' : 'Выберите способ регистрации:'}</p>
                <button type="button" className="auth-google-button" onClick={handleGoogleSignIn} disabled={authBusy}>
                  <svg aria-hidden="true" viewBox="0 0 48 48" width="20" height="20">
                    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
                  </svg>
                  {authBusy ? 'Подождите…' : authMode === 'login' ? 'Войти через Gmail' : 'Регистрация через Gmail'}
                </button>
                <button type="button" className="auth-secondary-button" onClick={() => { setAuthError(''); setAuthStep('phone') }} disabled={authBusy}>
                  {authMode === 'login' ? 'Войти по номеру телефона' : 'Регистрация по номеру телефона'}
                </button>
                {authError && <p className="form-error" role="alert">{authError}</p>}
                <button type="button" className="auth-back-button" onClick={() => { setAuthError(''); setAuthStep('choice') }}>← Назад</button>
              </div>
            ) : (
            <form className="account-form" onSubmit={authStep === 'phone' ? handleRegister : authStep === 'code' ? handleVerifyCode : handleCreateProfile}>
              {authStep === 'phone' ? (
                <>
                  <label>Номер телефона<input name="phone" type="tel" required placeholder="+996 555 123 456" /></label>
                  <p className="account-notice">Мы отправим одноразовый SMS-код для {authMode === 'login' ? 'входа' : 'регистрации'}.</p>
                  <button type="button" className="auth-back-button" onClick={() => { setAuthError(''); setAuthStep('method') }}>← Другой способ</button>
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
                    setPendingProfile(null)
                    setAuthStep('phone')
                  }}>Изменить номер</button>
                </>
              ) : (
                <>
                  {authNotice && <p className="account-notice auth-notice-highlight">{authNotice}</p>}
                  <label>Фамилия и имя<input name="name" required placeholder="Например: Айбек Осмонов" defaultValue={profileAccount?.displayName || ''} /></label>
                  {profileAccount?.phoneNumber ? (
                    <label>Подтверждённый номер<input value={profileAccount.phoneNumber} readOnly /></label>
                  ) : (
                    <>
                      <label>Gmail<input value={profileAccount?.email || ''} readOnly /></label>
                      <label>Телефон для связи<input name="contactPhone" type="tel" required placeholder="+996 555 123 456" /></label>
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
                  <p className="account-notice">Администратор назначается владельцем проекта в Firebase Console.</p>
                </>
              )}
              {authError && <p className="form-error" role="alert">{authError}</p>}
              <div id="recaptcha-container" />
              <button type="submit" className="submit-button" disabled={authBusy}>
                {authBusy ? 'Подождите…' : authStep === 'phone' ? 'Отправить SMS-код' : authStep === 'code' ? 'Подтвердить код' : 'Создать профиль'}
              </button>
            </form>
            )}
          </section>
        </div>
      )}
      <Footer
        supportDetails={supportDetails}
        user={currentUser}
        onNavigate={setActiveTab}
        onOpenAccount={openAccount}
      />
    </div>
  )
}

export default App
