import { useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import AdDetails from './AdDetails.jsx'
import Header from './widgets/Header/Header.jsx'
import Footer from './widgets/Footer/Footer.jsx'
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

const initialAds = [
  { id: 1, from: 'Бишкек', to: 'Ош', oblast: 'Ошская область', district: 'Кара-Суйский район', seats: 3, date: '2026-12-05', time: '08:30', phone: '+996555123456', price: '1500 сом', car: 'Toyota Camry', owner: false },
  { id: 2, from: 'Бишкек', to: 'Талас', oblast: 'Таласская область', district: 'Таласский район', seats: 2, date: '2026-12-05', time: '10:00', phone: '+996700234567', price: '1000 сом', car: 'Hyundai Sonata', owner: false },
  { id: 3, from: 'Бишкек', to: 'Каракол', oblast: 'Иссык-Кульская область', district: 'Тюпский район', seats: 4, date: '2026-12-06', time: '07:15', phone: '+996771345678', price: '900 сом', car: 'Nissan Tiida', owner: false },
  { id: 4, from: 'Ош', to: 'Баткен', oblast: 'Баткенская область', district: 'Баткенский район', seats: 1, date: '2026-12-07', time: '09:00', phone: '+996505456789', price: '1200 сом', car: 'Lada Granta', owner: false },
]
const OTHER_LOCATION = '__other__'
const MAX_CAR_PHOTO_FILE_SIZE = 10 * 1024 * 1024
const MAX_STORED_PHOTO_LENGTH = 550_000
const MAX_CAR_PHOTOS = 5

function getAdPhotos(ad) {
  if (Array.isArray(ad.photos)) return ad.photos.filter((photo) => typeof photo === 'string')
  return ad.photo ? [ad.photo] : []
}

function getStoredValue(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function formatPhone(phone) {
  const digits = phone.replace(/\D/g, '')
  return digits.startsWith('996') ? `+${digits}` : `+996${digits}`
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

  function submitProfile(event) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Укажите фамилию и имя.')
      return
    }
    onSave(name, photo)
    setError('')
    window.alert('Профиль сохранён.')
  }

  return (
    <section className="profile-page">
      <p className="eyebrow">Личный кабинет</p>
      <h1>{user.role === 'driver' ? 'Профиль водителя' : user.role === 'admin' ? 'Профиль администратора' : 'Профиль клиента'}</h1>
      <form className="profile-form" onSubmit={submitProfile}>
        <div className="profile-avatar">
          {photo ? <img src={photo} alt={`Фото ${name}`} /> : <span>{name.slice(0, 1).toUpperCase()}</span>}
        </div>
        <label>Фамилия и имя<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
        <label>Телефон<input value={user.phone} readOnly /></label>
        <label className="photo-upload-label">Фото профиля (необязательно)
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="submit-button">Сохранить профиль</button>
        <button type="button" className="sign-out-button" onClick={onSignOut}>Выйти из аккаунта</button>
      </form>
    </section>
  )
}

function App() {
  const [ads, setAds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('krtax-ads')) || initialAds
    } catch {
      return initialAds
    }
  })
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
  const [currentUser, setCurrentUser] = useState(() => getStoredValue('krtax-current-user', null))
  const [users, setUsers] = useState(() => getStoredValue('krtax-users', []))
  const [trips, setTrips] = useState(() => getStoredValue('krtax-trips', []))
  const [authOpen, setAuthOpen] = useState(false)
  const [authError, setAuthError] = useState('')
  const [profilePhoto, setProfilePhoto] = useState('')
  const [fontSize, setFontSize] = useState(() => localStorage.getItem('krtax-font-size') || 'medium')
  const [supportDetails, setSupportDetails] = useState(() => localStorage.getItem('krtax-support-details') || '')
  const photoTaskId = useRef(0)
  const [theme, setTheme] = useState(() => localStorage.getItem('krtax-theme') || 'light')
  const currentDate = new Date()
  const today = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`
  const myAdsStats = useMemo(() => {
    const ownedAds = ads.filter((ad) => ad.ownerPhone === currentUser?.phone || (ad.owner && !ad.ownerPhone && currentUser?.role === 'driver'))
    const upcomingAds = ownedAds.filter((ad) => ad.date >= today)
    return {
      total: ownedAds.length,
      upcoming: upcomingAds.length,
      completed: ownedAds.length - upcomingAds.length,
      availableSeats: upcomingAds.reduce((total, ad) => total + (Number(ad.seats) || 0), 0),
    }
  }, [ads, currentUser, today])
  const role = currentUser?.role || 'guest'
  const isAdmin = role === 'admin'
  const isDriver = role === 'driver'

  const visibleAds = useMemo(() => {
    let result = [...ads]
    if (activeTab === 'Сегодня') result = result.filter((ad) => ad.date === today)
    if (activeTab === 'По дате') result.sort((a, b) => a.date.localeCompare(b.date))
    if (activeTab === 'Мои Обьявления') {
      result = result.filter((ad) => ad.ownerPhone === currentUser?.phone || (ad.owner && !ad.ownerPhone && isDriver))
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
  }, [activeTab, ads, currentUser, isDriver, myAdsFilter, search, selectedDistrict, selectedOblast, selectedSettlement, today])

  function saveAds(nextAds) {
    localStorage.setItem('krtax-ads', JSON.stringify(nextAds))
    setAds(nextAds)
  }

  function saveTrips(nextTrips) {
    localStorage.setItem('krtax-trips', JSON.stringify(nextTrips))
    setTrips(nextTrips)
  }

  function openAccount() {
    setAuthError('')
    setProfilePhoto('')
    setAuthOpen(true)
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

  function handleRegister(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const phone = formatPhone(String(form.get('phone') || '').trim())
    const roleChoice = String(form.get('role') || '')
    const name = String(form.get('name') || '').trim()
    if (!/^\+996\d{9}$/.test(phone)) {
      setAuthError('Введите действующий номер Кыргызстана в формате +996 XXX XXX XXX.')
      return
    }
    if (!['client', 'driver', 'admin'].includes(roleChoice)) {
      setAuthError('Выберите тип аккаунта.')
      return
    }
    const registered = users.find((user) => user.phone === phone)
    if (registered) {
      if (registered.role !== roleChoice) {
        setAuthError('Этот номер уже зарегистрирован с другим типом аккаунта.')
        return
      }
      setCurrentUser(registered)
      localStorage.setItem('krtax-current-user', JSON.stringify(registered))
      setAuthOpen(false)
      setActiveTab('Сегодня')
      return
    }
    const account = {
      id: `${Date.now()}-${phone}`,
      name,
      phone,
      role: roleChoice,
      photo: profilePhoto,
      registeredAt: new Date().toISOString(),
    }
    const nextUsers = [...users, account]
    localStorage.setItem('krtax-users', JSON.stringify(nextUsers))
    localStorage.setItem('krtax-current-user', JSON.stringify(account))
    setUsers(nextUsers)
    setCurrentUser(account)
    setAuthOpen(false)
    setActiveTab('Сегодня')
  }

  function updateProfile(name, photo) {
    const updatedUser = { ...currentUser, name: name.trim(), photo }
    const nextUsers = users.map((user) => user.id === updatedUser.id ? updatedUser : user)
    localStorage.setItem('krtax-users', JSON.stringify(nextUsers))
    localStorage.setItem('krtax-current-user', JSON.stringify(updatedUser))
    setUsers(nextUsers)
    setCurrentUser(updatedUser)
  }

  function signOut() {
    localStorage.removeItem('krtax-current-user')
    setCurrentUser(null)
    setActiveTab('Сегодня')
  }

  function handleTripRequest(ad) {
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
      id: `${Date.now()}-${ad.id}`,
      clientPhone: currentUser.phone,
      driverName: ad.driverName || 'Водитель KR Taxi',
      driverPhone: ad.phone,
      from: ad.from,
      to: ad.to,
      date: ad.date,
      time: ad.time,
      price: ad.price,
      requestedAt: new Date().toISOString(),
      status: 'Запрос отправлен',
    }
    saveTrips([nextTrip, ...trips])
    return true
  }

  function toggleFontSize() {
    const nextSize = fontSize === 'large' ? 'medium' : fontSize === 'medium' ? 'small' : 'large'
    setFontSize(nextSize)
    localStorage.setItem('krtax-font-size', nextSize)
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

  function deleteAd(ad) {
    if (!window.confirm(`Удалить объявление «${ad.car}»?`)) return
    saveAds(ads.filter((item) => item.id !== ad.id))
    setOpenMenuId(null)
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

  function handleSubmit(event) {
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
    const nextId = ads.reduce((maxId, ad) => typeof ad.id === 'number' ? Math.max(maxId, ad.id) : maxId, 0) + 1
    const nextAd = {
      id: editingAd ? editingAd.id : nextId,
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
      photos: photoData,
      owner: true,
      ownerPhone: currentUser.phone,
      driverName: currentUser.name,
      driverPhoto: currentUser.photo,
    }
    try {
      saveAds(editingAd
        ? ads.map((ad) => ad.id === editingAd.id ? nextAd : ad)
        : [nextAd, ...ads])
    } catch (error) {
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        setFormError('В хранилище браузера не хватило места. Выберите фото поменьше или удалите старые объявления.')
        return
      }
      throw error
    }
    closeAddModal()
    setFormOblast('')
    setFormDistrict('')
    setFormSettlement('')
    setOpenMenuId(null)
    setActiveTab('Мои Обьявления')
    setMyAdsFilter('all')
  }

  const formDistricts = formOblast && formOblast !== OTHER_LOCATION && locations[formOblast]
    ? Object.keys(locations[formOblast])
    : []
  const formSettlements = formOblast && formOblast !== OTHER_LOCATION && formDistrict && formDistrict !== OTHER_LOCATION
    ? locations[formOblast]?.[formDistrict] || []
    : []
  const selectedAd = ads.find((ad) => ad.id === selectedAdId)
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
    <div id="top" className="app-shell" data-theme={theme} data-font-size={fontSize}>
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
        fontSize={fontSize}
        onFontSizeToggle={toggleFontSize}
        user={currentUser}
        onAccountClick={currentUser ? signOut : openAccount}
      />

      <main className="main-content">
        {!isListingTab && activeTab === 'Админ-панель' && isAdmin && (
          <section className="admin-dashboard">
            <header className="section-title">
              <div><p className="eyebrow">Управление KR Taxi</p><h1>Панель администратора</h1></div>
              <span className="admin-local-note">Показатели этого браузера</span>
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
                  localStorage.setItem('krtax-support-details', event.target.value)
                }} placeholder="Название банка и номер счёта / карты" />
              </label>
            </section>
          </section>
        )}

        {!isListingTab && activeTab === 'История поездок' && currentUser && (
          <section className="history-page">
            <p className="eyebrow">Ваши поездки</p><h1>История поездок</h1>
            {isDriver ? (
              ads.filter((ad) => (ad.ownerPhone === currentUser.phone || (ad.owner && !ad.ownerPhone && isDriver)) && ad.date < today).length
                ? ads.filter((ad) => (ad.ownerPhone === currentUser.phone || (ad.owner && !ad.ownerPhone && isDriver)) && ad.date < today).map((ad) => (
                  <article className="history-card" key={ad.id}><strong>{ad.from} → {ad.to}</strong><span>{ad.date} · {ad.time} · {ad.price}</span><small>{ad.car} · поездка отмечена по дате объявления</small></article>
                ))
                : <div className="empty-state"><h3>Завершённых поездок пока нет</h3><p>История появится после даты опубликованной поездки.</p></div>
            ) : trips.filter((trip) => trip.clientPhone === currentUser.phone).length
              ? trips.filter((trip) => trip.clientPhone === currentUser.phone).map((trip) => (
                <article className="history-card" key={trip.id}><strong>{trip.from} → {trip.to}</strong><span>{trip.date} · {trip.time} · {trip.price}</span><small>Водитель: {trip.driverName} · {trip.driverPhone} · {trip.status}</small></article>
              ))
              : <div className="empty-state"><h3>История поездок пока пуста</h3><p>Когда вы отправите запрос на бронирование, поездка появится здесь.</p></div>}
          </section>
        )}

        {!isListingTab && activeTab === 'Профиль' && currentUser && (
          <ProfilePage user={currentUser} onSave={updateProfile} onSignOut={signOut} />
        )}

        {isListingTab && <section className="search-panel">
          <div>
            <p className="eyebrow">Поездки по Кыргызстану</p>
            <h1>Найди таксиста рядом</h1>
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
              {((ad.ownerPhone === currentUser?.phone || (ad.owner && !ad.ownerPhone && isDriver)) && activeTab === 'Мои Обьявления') && (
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
              <div className="empty-icon">⌁</div>
              <h3>Подходящих объявлений нет</h3>
              <p>Измените область, район или добавьте новое объявление.</p>
            </div>
          )}
        </section>}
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
        <div className="modal-backdrop" onMouseDown={() => setAuthOpen(false)}>
          <section className="modal account-modal" role="dialog" aria-modal="true" aria-labelledby="account-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div><p className="eyebrow">KR Taxi</p><h2 id="account-title">Регистрация</h2></div>
              <button type="button" className="close-button" onClick={() => setAuthOpen(false)} aria-label="Закрыть">×</button>
            </div>
            <form className="account-form" onSubmit={handleRegister}>
              <label>Фамилия и имя<input name="name" required placeholder="Например: Айбек Осмонов" /></label>
              <label>Номер телефона<input name="phone" type="tel" required placeholder="+996 555 123 456" /></label>
              <label>Зарегистрироваться как
                <select name="role" required defaultValue="client">
                  <option value="client">Клиент / обычный пользователь</option>
                  <option value="driver">Водитель</option>
                  <option value="admin">Администратор</option>
                </select>
              </label>
              <label className="photo-upload-label">Фото профиля (необязательно)
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleProfilePhoto} />
              </label>
              {profilePhoto && <img className="account-photo-preview" src={profilePhoto} alt="Фото профиля" />}
              {authError && <p className="form-error" role="alert">{authError}</p>}
              <p className="account-notice">Демо-регистрация сохраняется только в этом браузере. Подтверждение номера по SMS и защита роли администратора требуют серверной настройки.</p>
              <button type="submit" className="submit-button">Продолжить</button>
            </form>
          </section>
        </div>
      )}
      <Footer supportDetails={supportDetails} />
    </div>
  )
}

export default App
