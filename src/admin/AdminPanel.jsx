import { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, deleteDoc, deleteField, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from '../firebase.jsx'
import { NewsManagement } from '../widgets/News/News.jsx'
import { compressNewsPhoto, formatUserId, getAdPhotos, getErrorMessage } from '../utils.js'
import { BAN_OPTIONS, buildBan, describeBan, getActiveBan } from './bans.js'
import styles from './AdminPanel.module.scss'

const SECTIONS = [
  { id: 'overview', label: 'Обзор' },
  { id: 'ads', label: 'Объявления' },
  { id: 'users', label: 'Пользователи' },
  { id: 'trips', label: 'Поездки' },
  { id: 'reviews', label: 'Отзывы' },
  { id: 'news', label: 'Новости' },
  { id: 'log', label: 'Журнал' },
  { id: 'settings', label: 'Настройки' },
]

const LOG_LIMIT = 200
const LOG_ACTIONS = { ban: 'Блокировка', unban: 'Разблокировка', view_as: 'Просмотр аккаунта' }
const LOG_BADGE = { ban: styles.badgeRed, unban: styles.badgeBlue, view_as: styles.badgeYellow }

const ROLE_LABELS = { client: 'Клиент', driver: 'Водитель', admin: 'Администратор' }
const TRIP_STATUSES = ['Запрос отправлен', 'Подтверждена', 'Завершена', 'Отменена']
const WEEKDAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']

function includesText(values, needle) {
  if (!needle) return true
  return values.filter(Boolean).join(' ').toLowerCase().includes(needle)
}

function formatDateTime(value) {
  if (!value) return '—'
  const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value)
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function daysAgoIso(days) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString()
}

// Выгрузка в CSV (с BOM, чтобы Excel правильно открыл кириллицу).
function downloadCsv(filename, columns, rows) {
  const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const lines = [
    columns.map((column) => escape(column.label)).join(';'),
    ...rows.map((row) => columns.map((column) => escape(column.value(row))).join(';')),
  ]
  const bom = String.fromCharCode(0xfeff)
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function barHeight(value, max) {
  if (!max) return '3%'
  return `${Math.max(3, Math.round((value / max) * 100))}%`
}

// Склеивает имена классов, пропуская пустые значения.
function cx(...classNames) {
  return classNames.filter(Boolean).join(' ')
}

const ROLE_BADGE = { driver: styles.badgeBlue, admin: styles.badgeYellow }
const STATUS_BADGE = [styles.badgeYellow, '', styles.badgeBlue, styles.badgeRed]

function Badge({ variant, children }) {
  return <em className={cx(styles.badge, variant)}>{children}</em>
}

function Toolbar({ search, onSearch, placeholder, children, onExport }) {
  return (
    <div className={styles.toolbar}>
      <input
        className={styles.search}
        type="search"
        value={search}
        onChange={(event) => onSearch(event.target.value)}
        placeholder={placeholder}
      />
      {children}
      {onExport && <button type="button" className={styles.ghostButton} onClick={onExport}>Экспорт CSV</button>}
    </div>
  )
}

function Segmented({ value, onChange, options, label }) {
  return (
    <div className={styles.segmented} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={cx(styles.segment, value === option.value && styles.segmentActive)}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {option.count !== undefined && <span className={styles.counter}>{option.count}</span>}
        </button>
      ))}
    </div>
  )
}

function SectionHeading({ eyebrow, title, count, children }) {
  return (
    <div className={styles.sectionHeading}>
      <div>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h2 className={styles.cardTitle}>{title}<span className={styles.count}>{count}</span></h2>
      </div>
      {children}
    </div>
  )
}

function EmptyRow({ children }) {
  return <p className={styles.empty}>{children}</p>
}

function AdminPanel({ ads, today, currentUser, supportDetails, newsItems, onOpenAd, onViewAs, onExit }) {
  const [section, setSection] = useState('overview')
  const [users, setUsers] = useState([])
  const [trips, setTrips] = useState([])
  const [reviews, setReviews] = useState([])
  const [adminLog, setAdminLog] = useState([])
  const [logError, setLogError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState('')

  const [adSearch, setAdSearch] = useState('')
  const [adFilter, setAdFilter] = useState('upcoming')
  const [userSearch, setUserSearch] = useState('')
  const [userRole, setUserRole] = useState('all')
  const [tripSearch, setTripSearch] = useState('')
  const [tripStatus, setTripStatus] = useState('all')

  const [supportDraft, setSupportDraft] = useState(supportDetails)
  const [supportSaving, setSupportSaving] = useState(false)
  const [supportMessage, setSupportMessage] = useState(null)

  useEffect(() => {
    const onError = (error) => setLoadError(getErrorMessage(error))
    const subscribe = (source, setter, handleError = onError) => onSnapshot(typeof source === 'string' ? collection(db, source) : source, (snapshot) => {
      setter(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
    }, handleError)
    const unsubscribers = [
      subscribe('users', setUsers),
      subscribe('trips', setTrips),
      subscribe('reviews', setReviews),
      // Ошибка журнала не должна мешать остальной панели (например, правила ещё не задеплоены).
      subscribe(query(collection(db, 'adminLog'), orderBy('at', 'desc'), limit(LOG_LIMIT)), setAdminLog, (error) => setLogError(getErrorMessage(error))),
    ]
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe())
  }, [])

  // Обновляем черновик реквизитов, если их изменили в другом окне.
  const [lastSupportDetails, setLastSupportDetails] = useState(supportDetails)
  if (supportDetails !== lastSupportDetails) {
    setLastSupportDetails(supportDetails)
    setSupportDraft(supportDetails)
  }

  const usersById = useMemo(() => new Map(users.map((user) => [user.id, user])), [users])
  const tripsById = useMemo(() => new Map(trips.map((trip) => [trip.id, trip])), [trips])

  const stats = useMemo(() => {
    const weekAgo = daysAgoIso(7)
    const count = (role) => users.filter((user) => user.role === role).length
    const upcomingAds = ads.filter((ad) => ad.date >= today)
    const ratings = reviews.map((review) => Number(review.rating)).filter(Boolean)
    return {
      users: users.length,
      clients: count('client'),
      drivers: count('driver'),
      admins: count('admin'),
      banned: users.filter((user) => getActiveBan(user)).length,
      newUsers: users.filter((user) => String(user.registeredAt || '') >= weekAgo).length,
      ads: ads.length,
      upcomingAds: upcomingAds.length,
      todayAds: ads.filter((ad) => ad.date === today).length,
      seats: upcomingAds.reduce((total, ad) => total + (Number(ad.seats) || 0), 0),
      trips: trips.length,
      newTrips: trips.filter((trip) => String(trip.requestedAt || '') >= weekAgo).length,
      pendingTrips: trips.filter((trip) => !trip.status || trip.status === TRIP_STATUSES[0]).length,
      reviews: reviews.length,
      avgRating: ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '—',
    }
  }, [ads, reviews, today, trips, users])

  const monthStats = useMemo(() => Array.from({ length: 6 }, (_, index) => {
    const date = new Date()
    date.setDate(1)
    date.setMonth(date.getMonth() - (5 - index))
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    return {
      key,
      label: date.toLocaleDateString('ru-RU', { month: 'short' }),
      clients: users.filter((user) => user.role === 'client' && String(user.registeredAt || '').startsWith(key)).length,
      drivers: users.filter((user) => user.role === 'driver' && String(user.registeredAt || '').startsWith(key)).length,
      trips: trips.filter((trip) => String(trip.requestedAt || '').startsWith(key)).length,
    }
  }), [trips, users])
  const monthMax = Math.max(0, ...monthStats.flatMap((month) => [month.clients, month.drivers, month.trips]))

  const weekdayStats = useMemo(() => WEEKDAYS.map((label, day) => ({
    label,
    value: ads.filter((ad) => new Date(`${ad.date}T${ad.time || '00:00'}`).getDay() === day).length,
  })), [ads])
  const weekdayMax = Math.max(0, ...weekdayStats.map((day) => day.value))

  const hourStats = useMemo(() => Array.from({ length: 24 }, (_, hour) => ({
    label: `${String(hour).padStart(2, '0')}:00`,
    value: ads.filter((ad) => Number(String(ad.time || '00:00').slice(0, 2)) === hour).length,
  })), [ads])
  const hourMax = Math.max(0, ...hourStats.map((hour) => hour.value))

  const topRoutes = useMemo(() => {
    const counts = new Map()
    ads.forEach((ad) => {
      const key = `${ad.from} → ${ad.to}`
      counts.set(key, (counts.get(key) || 0) + 1)
    })
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [ads])

  const topDrivers = useMemo(() => {
    const counts = new Map()
    ads.forEach((ad) => {
      const key = ad.ownerUid || ad.phone
      const entry = counts.get(key) || { name: ad.driverName || usersById.get(ad.ownerUid)?.name || ad.phone, count: 0 }
      entry.count += 1
      counts.set(key, entry)
    })
    return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 5)
  }, [ads, usersById])

  const filteredAds = useMemo(() => {
    const needle = adSearch.trim().toLowerCase()
    return ads
      .filter((ad) => adFilter === 'all' || (adFilter === 'upcoming' ? ad.date >= today : ad.date < today))
      .filter((ad) => includesText([ad.from, ad.to, ad.oblast, ad.district, ad.car, ad.plate, ad.phone, ad.driverName], needle))
      .sort((a, b) => (adFilter === 'past'
        ? `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)
        : `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)))
  }, [adFilter, adSearch, ads, today])

  const filteredUsers = useMemo(() => {
    const needle = userSearch.trim().toLowerCase()
    return users
      .filter((user) => userRole === 'all' || (userRole === 'banned' ? getActiveBan(user) : user.role === userRole))
      .filter((user) => includesText([user.name, user.phone, user.email, formatUserId(user.userNumber)], needle))
      .sort((a, b) => (a.userNumber || Infinity) - (b.userNumber || Infinity))
  }, [userRole, userSearch, users])

  const filteredTrips = useMemo(() => {
    const needle = tripSearch.trim().toLowerCase()
    return trips
      .filter((trip) => tripStatus === 'all' || (trip.status || TRIP_STATUSES[0]) === tripStatus)
      .filter((trip) => includesText([trip.from, trip.to, trip.driverName, trip.driverPhone, trip.clientPhone, usersById.get(trip.clientUid)?.name], needle))
      .sort((a, b) => String(b.requestedAt || '').localeCompare(String(a.requestedAt || '')))
  }, [tripSearch, tripStatus, trips, usersById])

  const sortedReviews = useMemo(
    () => [...reviews].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))),
    [reviews],
  )

  async function runAction(id, action) {
    setBusyId(id)
    setActionError('')
    try {
      await action()
    } catch (error) {
      setActionError(getErrorMessage(error))
    } finally {
      setBusyId('')
    }
  }

  function deleteAd(ad) {
    if (!window.confirm(`Удалить объявление «${ad.from} → ${ad.to}» (${ad.car})?`)) return
    runAction(ad.id, () => deleteDoc(doc(db, 'ads', String(ad.id))))
  }

  function deletePastAds() {
    const pastAds = ads.filter((ad) => ad.date < today)
    if (!pastAds.length) return
    if (!window.confirm(`Удалить все прошедшие объявления (${pastAds.length})? Это действие нельзя отменить.`)) return
    runAction('past-ads', () => Promise.all(pastAds.map((ad) => deleteDoc(doc(db, 'ads', String(ad.id))))))
  }

  function changeRole(user, role) {
    if (user.id === currentUser.id) return
    const warning = role === 'admin'
      ? `Назначить ${user.name} администратором? Он получит полный доступ к панели.`
      : `Изменить роль ${user.name} на «${ROLE_LABELS[role]}»?`
    if (!window.confirm(warning)) return
    runAction(user.id, () => updateDoc(doc(db, 'users', user.id), { role }))
  }

  function deleteUser(user) {
    if (user.id === currentUser.id) return
    if (!window.confirm(`Удалить профиль ${user.name}? Аккаунт входа останется в Firebase Authentication, при следующем входе пользователь заполнит профиль заново.`)) return
    runAction(user.id, () => deleteDoc(doc(db, 'users', user.id)))
  }

  function banUser(user, duration) {
    const option = BAN_OPTIONS.find((item) => item.value === duration)
    if (!option) return
    const reason = window.prompt(`Заблокировать ${user.name} ${option.label}?\nПричина (увидит пользователь, можно оставить пустой):`, '')
    if (reason === null) return
    runAction(user.id, () => {
      // Блокировка и запись в журнал сохраняются вместе (обе или ни одной).
      const batch = writeBatch(db)
      batch.update(doc(db, 'users', user.id), { ban: buildBan(duration, reason, currentUser.id) })
      batch.set(doc(collection(db, 'adminLog')), logEntry('ban', user.id, { duration, reason: reason.trim().slice(0, 300) }))
      return batch.commit()
    })
  }

  function unbanUser(user) {
    if (!window.confirm(`Разблокировать ${user.name}?`)) return
    runAction(user.id, () => {
      const batch = writeBatch(db)
      batch.update(doc(db, 'users', user.id), { ban: deleteField() })
      batch.set(doc(collection(db, 'adminLog')), logEntry('unban', user.id))
      return batch.commit()
    })
  }

  function logEntry(action, targetUid, details = {}) {
    return { adminUid: currentUser.id, action, targetUid, ...details, at: serverTimestamp() }
  }

  function deleteUserAds(user, userAds) {
    if (!window.confirm(`Удалить все объявления ${user.name} (${userAds.length})? Это действие нельзя отменить.`)) return
    runAction(user.id, () => Promise.all(userAds.map((ad) => deleteDoc(doc(db, 'ads', String(ad.id))))))
  }

  function deleteReview(review, clientName) {
    if (!window.confirm(`Удалить отзыв ${clientName}? Это действие нельзя отменить.`)) return
    runAction(review.id, () => deleteDoc(doc(db, 'reviews', review.id)))
  }

  // «Открыть как пользователь»: сайт показывается так, как его видит пользователь,
  // и админ может править его объявления и профиль. Пароль пользователя не нужен.
  function viewAs(user) {
    if (!window.confirm(`Открыть сайт от имени ${user.name}?\nВы увидите его объявления, поездки и профиль и сможете их изменить. Действие записывается в журнал.`)) return
    runAction(user.id, async () => {
      await addDoc(collection(db, 'adminLog'), logEntry('view_as', user.id))
      onViewAs(user)
    })
  }

  function changeTripStatus(trip, status) {
    runAction(trip.id, () => updateDoc(doc(db, 'trips', trip.id), { status, statusUpdatedAt: new Date().toISOString() }))
  }

  function deleteTrip(trip) {
    if (!window.confirm(`Удалить запрос на поездку «${trip.from} → ${trip.to}»?`)) return
    runAction(trip.id, () => deleteDoc(doc(db, 'trips', trip.id)))
  }

  async function saveSupportDetails(event) {
    event.preventDefault()
    setSupportSaving(true)
    setSupportMessage(null)
    try {
      await setDoc(doc(db, 'settings', 'public'), { supportDetails: supportDraft.trim() }, { merge: true })
      setSupportMessage({ ok: true, text: 'Реквизиты сохранены.' })
    } catch (error) {
      setSupportMessage({ ok: false, text: getErrorMessage(error) })
    } finally {
      setSupportSaving(false)
    }
  }

  async function saveNewsItem(newsItem, id) {
    try {
      const timestamp = new Date().toISOString()
      const newsRef = id ? doc(db, 'news', id) : doc(collection(db, 'news'))
      // Фото новости уже сжато и хранится прямо в документе (без Firebase Storage).
      const savedNews = { ...newsItem, image: newsItem.image || '', imageStoragePath: '' }
      if (id) {
        await updateDoc(newsRef, { ...savedNews, updatedAt: timestamp })
      } else {
        await setDoc(newsRef, { ...savedNews, createdAt: timestamp, updatedAt: timestamp })
      }
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error })
    }
  }

  async function deleteNewsItem(id) {
    try {
      await deleteDoc(doc(db, 'news', id))
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error })
    }
  }

  function exportAds() {
    downloadCsv(`krtaxi-ads-${today}.csv`, [
      { label: 'Откуда', value: (ad) => ad.from },
      { label: 'Куда', value: (ad) => ad.to },
      { label: 'Область', value: (ad) => ad.oblast },
      { label: 'Район', value: (ad) => ad.district },
      { label: 'Дата', value: (ad) => ad.date },
      { label: 'Время', value: (ad) => ad.time },
      { label: 'Места', value: (ad) => ad.seats },
      { label: 'Цена', value: (ad) => ad.price },
      { label: 'Автомобиль', value: (ad) => ad.car },
      { label: 'Госномер', value: (ad) => ad.plate },
      { label: 'Водитель', value: (ad) => ad.driverName },
      { label: 'Телефон', value: (ad) => ad.phone },
    ], filteredAds)
  }

  function exportUsers() {
    downloadCsv(`krtaxi-users-${today}.csv`, [
      { label: 'ID', value: (user) => formatUserId(user.userNumber) },
      { label: 'Имя', value: (user) => user.name },
      { label: 'Роль', value: (user) => ROLE_LABELS[user.role] || user.role },
      { label: 'Телефон', value: (user) => user.phone },
      { label: 'Email', value: (user) => user.email },
      { label: 'Способ входа', value: (user) => user.authProvider },
      { label: 'Регистрация', value: (user) => formatDateTime(user.registeredAt) },
    ], filteredUsers)
  }

  function exportTrips() {
    downloadCsv(`krtaxi-trips-${today}.csv`, [
      { label: 'Откуда', value: (trip) => trip.from },
      { label: 'Куда', value: (trip) => trip.to },
      { label: 'Дата', value: (trip) => trip.date },
      { label: 'Время', value: (trip) => trip.time },
      { label: 'Цена', value: (trip) => trip.price },
      { label: 'Клиент', value: (trip) => usersById.get(trip.clientUid)?.name || '' },
      { label: 'Телефон клиента', value: (trip) => trip.clientPhone },
      { label: 'Водитель', value: (trip) => trip.driverName },
      { label: 'Телефон водителя', value: (trip) => trip.driverPhone },
      { label: 'Статус', value: (trip) => trip.status || TRIP_STATUSES[0] },
      { label: 'Запрошено', value: (trip) => formatDateTime(trip.requestedAt) },
    ], filteredTrips)
  }

  const sectionCounts = {
    ads: stats.upcomingAds,
    users: stats.users,
    trips: stats.pendingTrips,
    reviews: stats.reviews,
    news: newsItems.length,
  }

  return (
    <section className={styles.panel}>
      <header className={styles.header}>
        <div><p className={styles.eyebrow}>Управление KR Taxi</p><h1 className={styles.title}>Панель администратора</h1></div>
        <div className={styles.rowActions}>
          <span className={styles.note}>Данные Firebase обновляются в реальном времени</span>
          <button type="button" className={styles.ghostButton} onClick={onExit}>← На сайт</button>
        </div>
      </header>

      <nav className={styles.tabs} aria-label="Разделы админ-панели">
        {SECTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={cx(styles.tab, section === item.id && styles.tabActive)}
            aria-current={section === item.id ? 'page' : undefined}
            onClick={() => setSection(item.id)}
          >
            {item.label}
            {sectionCounts[item.id] > 0 && <span className={styles.counter}>{sectionCounts[item.id]}</span>}
          </button>
        ))}
      </nav>

      {loadError && <p className={styles.error} role="alert">{loadError}</p>}
      {actionError && <p className={styles.error} role="alert">{actionError}</p>}

      {section === 'overview' && (
        <>
          <div className={styles.metrics}>
            <article className={styles.metric}><span>Пользователи</span><strong>{stats.users}</strong><small>+{stats.newUsers} за 7 дней</small></article>
            <article className={styles.metric}><span>Водители / клиенты</span><strong>{stats.drivers} / {stats.clients}</strong><small>администраторов: {stats.admins} · заблокировано: {stats.banned}</small></article>
            <article className={styles.metric}><span>Активные объявления</span><strong>{stats.upcomingAds}</strong><small>сегодня: {stats.todayAds} · мест: {stats.seats}</small></article>
            <article className={styles.metric}><span>Запросы на поездки</span><strong>{stats.trips}</strong><small>+{stats.newTrips} за 7 дней · ждут: {stats.pendingTrips}</small></article>
            <article className={styles.metric}><span>Всего объявлений</span><strong>{stats.ads}</strong><small>прошедших: {stats.ads - stats.upcomingAds}</small></article>
            <article className={styles.metric}><span>Отзывы</span><strong>{stats.reviews}</strong><small>средняя оценка: {stats.avgRating}</small></article>
            <article className={styles.metric}><span>Новости</span><strong>{newsItems.length}</strong><small>опубликовано</small></article>
            <article className={styles.metric}><span>Реквизиты</span><strong className={styles.metricText}>{supportDetails ? 'Указаны' : 'Нет'}</strong><small>в подвале сайта</small></article>
          </div>

          <div className={styles.chartGrid}>
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Рост клиентов, водителей и запросов</h2>
              <div className={styles.bars}>
                {monthStats.map((month) => (
                  <div key={month.key} className={styles.barsColumn}>
                    <div className={styles.barsGroup}>
                      <span title={`${month.clients} клиентов`} style={{ height: barHeight(month.clients, monthMax) }} />
                      <span className={styles.bar2} title={`${month.drivers} водителей`} style={{ height: barHeight(month.drivers, monthMax) }} />
                      <span className={styles.bar3} title={`${month.trips} запросов`} style={{ height: barHeight(month.trips, monthMax) }} />
                    </div>
                    <small>{month.label}</small>
                  </div>
                ))}
              </div>
              <p className={styles.legend}><span>Клиенты</span><span>Водители</span><span>Запросы поездок</span></p>
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Объявления по дням недели</h2>
              <div className={styles.bars}>
                {weekdayStats.map((day) => (
                  <div className={styles.barsColumn} key={day.label}>
                    <strong>{day.value}</strong>
                    <div className={styles.barsGroup}><span className={styles.barWide} style={{ height: barHeight(day.value, weekdayMax) }} /></div>
                    <small>{day.label}</small>
                  </div>
                ))}
              </div>
            </section>

            <section className={cx(styles.card, styles.wide)}>
              <h2 className={styles.cardTitle}>Расписание объявлений по часу отправления</h2>
              <div className={styles.hours} aria-label="Количество объявлений на каждый час">
                {hourStats.map((hour) => (
                  <div key={hour.label} title={`${hour.label}: ${hour.value} объявл.`}>
                    <span style={{ height: barHeight(hour.value, hourMax) }} />
                  </div>
                ))}
              </div>
              <div className={styles.hourLabels}><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span></div>
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Популярные маршруты</h2>
              {topRoutes.length ? (
                <ol className={styles.rank}>
                  {topRoutes.map(([route, count]) => (
                    <li key={route}><span>{route}</span><b>{count}</b><i style={{ width: barHeight(count, topRoutes[0][1]) }} /></li>
                  ))}
                </ol>
              ) : <EmptyRow>Объявлений пока нет.</EmptyRow>}
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Самые активные водители</h2>
              {topDrivers.length ? (
                <ol className={styles.rank}>
                  {topDrivers.map((driver) => (
                    <li key={driver.name}><span>{driver.name}</span><b>{driver.count}</b><i style={{ width: barHeight(driver.count, topDrivers[0].count) }} /></li>
                  ))}
                </ol>
              ) : <EmptyRow>Объявлений пока нет.</EmptyRow>}
            </section>
          </div>
        </>
      )}

      {section === 'ads' && (
        <section className={styles.section}>
          <SectionHeading eyebrow="Модерация" title="Объявления" count={filteredAds.length}>
            <button type="button" className={styles.dangerButton} onClick={deletePastAds} disabled={busyId === 'past-ads' || stats.ads === stats.upcomingAds}>
              {busyId === 'past-ads' ? 'Удаляем…' : 'Удалить прошедшие'}
            </button>
          </SectionHeading>
          <Toolbar search={adSearch} onSearch={setAdSearch} placeholder="Маршрут, авто, госномер, телефон, водитель" onExport={exportAds}>
            <Segmented
              label="Фильтр объявлений"
              value={adFilter}
              onChange={setAdFilter}
              options={[
                { value: 'upcoming', label: 'Предстоящие', count: stats.upcomingAds },
                { value: 'past', label: 'Прошедшие', count: stats.ads - stats.upcomingAds },
                { value: 'all', label: 'Все', count: stats.ads },
              ]}
            />
          </Toolbar>
          {filteredAds.length ? filteredAds.map((ad) => {
            const photo = getAdPhotos(ad)[0]
            return (
              <article className={styles.row} key={ad.id}>
                {photo ? <img className={styles.thumb} src={photo} alt="" loading="lazy" /> : <span className={styles.thumb} />}
                <div className={styles.rowMain}>
                  <strong>
                    {ad.from} → {ad.to}
                    {ad.date < today && <Badge variant={styles.badgeMuted}>прошло</Badge>}
                    {ad.date === today && <Badge>сегодня</Badge>}
                  </strong>
                  <small>{ad.date} в {ad.time} · {ad.seats} мест · {ad.price}</small>
                  <small>{ad.car}{ad.plate ? ` · ${ad.plate}` : ''} · {ad.driverName || 'Водитель'} · <a href={`tel:${ad.phone}`}>{ad.phone}</a></small>
                </div>
                <div className={styles.rowActions}>
                  <button type="button" className={styles.ghostButton} onClick={() => onOpenAd(ad.id)}>Открыть</button>
                  <button type="button" className={styles.dangerButton} disabled={busyId === ad.id} onClick={() => deleteAd(ad)}>Удалить</button>
                </div>
              </article>
            )
          }) : <EmptyRow>Ничего не найдено.</EmptyRow>}
        </section>
      )}

      {section === 'users' && (
        <section className={styles.section}>
          <SectionHeading eyebrow="Аккаунты" title="Пользователи" count={filteredUsers.length} />
          <Toolbar search={userSearch} onSearch={setUserSearch} placeholder="Имя, телефон, email или ID" onExport={exportUsers}>
            <Segmented
              label="Фильтр по роли"
              value={userRole}
              onChange={setUserRole}
              options={[
                { value: 'all', label: 'Все', count: stats.users },
                { value: 'client', label: 'Клиенты', count: stats.clients },
                { value: 'driver', label: 'Водители', count: stats.drivers },
                { value: 'admin', label: 'Админы', count: stats.admins },
                { value: 'banned', label: 'Заблокированные', count: stats.banned },
              ]}
            />
          </Toolbar>
          {filteredUsers.length ? filteredUsers.map((user) => {
            const isSelf = user.id === currentUser.id
            const protectedUser = isSelf || user.role === 'admin'
            const ban = getActiveBan(user)
            const userAds = ads.filter((ad) => ad.ownerUid === user.id)
            const adsCount = userAds.length
            const tripsCount = trips.filter((trip) => trip.clientUid === user.id).length
            return (
              <article className={styles.row} key={user.id}>
                {user.photo
                  ? <img className={styles.avatar} src={user.photo} alt="" loading="lazy" />
                  : <span className={styles.avatar}>{String(user.name || '?').slice(0, 1).toUpperCase()}</span>}
                <div className={styles.rowMain}>
                  <strong>
                    {user.name || 'Без имени'}
                    <Badge variant={ROLE_BADGE[user.role]}>{ROLE_LABELS[user.role] || user.role}</Badge>
                    {isSelf && <Badge variant={styles.badgeMuted}>это вы</Badge>}
                    {ban && <Badge variant={styles.badgeRed}>{ban.permanent ? 'заблокирован навсегда' : 'заблокирован'}</Badge>}
                  </strong>
                  <small>ID {formatUserId(user.userNumber)} · {user.phone ? <a href={`tel:${user.phone}`}>{user.phone}</a> : 'без телефона'}{user.email ? ` · ${user.email}` : ''}</small>
                  <small>Регистрация: {formatDateTime(user.registeredAt)} · {user.role === 'driver' ? `объявлений: ${adsCount}` : `запросов: ${tripsCount}`}</small>
                  {ban && <small>{describeBan(ban)}</small>}
                </div>
                <div className={styles.rowActions}>
                  {!protectedUser && (
                    <button type="button" className={styles.ghostButton} disabled={busyId === user.id} onClick={() => viewAs(user)}>
                      Открыть как пользователь
                    </button>
                  )}
                  {!protectedUser && (ban ? (
                    <button type="button" className={styles.ghostButton} disabled={busyId === user.id} onClick={() => unbanUser(user)}>Разблокировать</button>
                  ) : (
                    <select
                      className={styles.select}
                      value=""
                      disabled={busyId === user.id}
                      onChange={(event) => banUser(user, event.target.value)}
                      aria-label={`Заблокировать ${user.name}`}
                    >
                      <option value="" disabled>Заблокировать…</option>
                      {BAN_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  ))}
                  {!protectedUser && adsCount > 0 && (
                    <button type="button" className={styles.dangerButton} disabled={busyId === user.id} onClick={() => deleteUserAds(user, userAds)}>
                      Удалить объявления ({adsCount})
                    </button>
                  )}
                  <select
                    className={styles.select}
                    value={user.role}
                    disabled={isSelf || busyId === user.id}
                    onChange={(event) => changeRole(user, event.target.value)}
                    aria-label={`Роль пользователя ${user.name}`}
                  >
                    {Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                  <button
                    type="button"
                    className={styles.dangerButton}
                    disabled={isSelf || busyId === user.id || Boolean(ban)}
                    title={ban ? 'Сначала снимите блокировку: удаление профиля стёрло бы и бан' : undefined}
                    onClick={() => deleteUser(user)}
                  >
                    Удалить
                  </button>
                </div>
              </article>
            )
          }) : <EmptyRow>Пользователи не найдены.</EmptyRow>}
        </section>
      )}

      {section === 'trips' && (
        <section className={styles.section}>
          <SectionHeading eyebrow="Бронирования" title="Запросы на поездки" count={filteredTrips.length} />
          <Toolbar search={tripSearch} onSearch={setTripSearch} placeholder="Маршрут, водитель, клиент, телефон" onExport={exportTrips}>
            <select className={styles.select} value={tripStatus} onChange={(event) => setTripStatus(event.target.value)} aria-label="Фильтр по статусу">
              <option value="all">Все статусы</option>
              {TRIP_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </Toolbar>
          {filteredTrips.length ? filteredTrips.map((trip) => {
            const client = usersById.get(trip.clientUid)
            const status = trip.status || TRIP_STATUSES[0]
            return (
              <article className={styles.row} key={trip.id}>
                <div className={styles.rowMain}>
                  <strong>{trip.from} → {trip.to} <Badge variant={STATUS_BADGE[TRIP_STATUSES.indexOf(status)]}>{status}</Badge></strong>
                  <small>{trip.date} в {trip.time} · {trip.price} · запрошено {formatDateTime(trip.requestedAt)}</small>
                  <small>Клиент: {client?.name || '—'} · <a href={`tel:${trip.clientPhone}`}>{trip.clientPhone}</a> · Водитель: {trip.driverName} · <a href={`tel:${trip.driverPhone}`}>{trip.driverPhone}</a></small>
                </div>
                <div className={styles.rowActions}>
                  <select
                    className={styles.select}
                    value={status}
                    disabled={busyId === trip.id}
                    onChange={(event) => changeTripStatus(trip, event.target.value)}
                    aria-label="Статус поездки"
                  >
                    {TRIP_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                  <button type="button" className={styles.dangerButton} disabled={busyId === trip.id} onClick={() => deleteTrip(trip)}>Удалить</button>
                </div>
              </article>
            )
          }) : <EmptyRow>Запросов не найдено.</EmptyRow>}
        </section>
      )}

      {section === 'reviews' && (
        <section className={styles.section}>
          <SectionHeading eyebrow="Обратная связь" title="Отзывы клиентов" count={reviews.length}>
            <span className={styles.ratingBig}>★ {stats.avgRating}</span>
          </SectionHeading>
          {sortedReviews.length ? sortedReviews.map((review) => {
            const trip = tripsById.get(review.tripId)
            const client = usersById.get(review.clientUid)
            return (
              <article className={styles.row} key={review.id}>
                <div className={styles.rowMain}>
                  <strong><span className={styles.stars} aria-label={`Оценка ${review.rating} из 5`}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span> {client?.name || 'Клиент'}</strong>
                  <small>{trip ? `${trip.from} → ${trip.to} · ${trip.date} · водитель ${trip.driverName}` : 'Поездка удалена'} · {formatDateTime(review.createdAt)}</small>
                  {review.comment && <p className={styles.reviewText}>{review.comment}</p>}
                </div>
                <div className={styles.rowActions}>
                  <button type="button" className={styles.dangerButton} disabled={busyId === review.id} onClick={() => deleteReview(review, client?.name || 'клиента')}>
                    Удалить
                  </button>
                </div>
              </article>
            )
          }) : <EmptyRow>Отзывов пока нет.</EmptyRow>}
        </section>
      )}

      {section === 'news' && (
        <div className={styles.newsWrap}>
          <NewsManagement
            items={newsItems}
            today={today}
            onSave={saveNewsItem}
            onDelete={deleteNewsItem}
            compressPhoto={compressNewsPhoto}
          />
        </div>
      )}

      {section === 'log' && (
        <section className={styles.section}>
          <SectionHeading eyebrow="Безопасность" title="Журнал действий администраторов" count={adminLog.length} />
          <p className={styles.note}>Блокировки, разблокировки и просмотры чужих аккаунтов. Последние {LOG_LIMIT} записей, удалить запись нельзя.</p>
          {logError && <p className={styles.error} role="alert">{logError}</p>}
          {adminLog.length ? adminLog.map((entry) => {
            const admin = usersById.get(entry.adminUid)
            const target = usersById.get(entry.targetUid)
            const duration = BAN_OPTIONS.find((option) => option.value === entry.duration)
            return (
              <article className={styles.row} key={entry.id}>
                <div className={styles.rowMain}>
                  <strong>
                    <Badge variant={LOG_BADGE[entry.action]}>{LOG_ACTIONS[entry.action] || entry.action}</Badge>
                    {target ? `${target.name || 'Без имени'} · ID ${formatUserId(target.userNumber)}` : 'Профиль удалён'}
                  </strong>
                  <small>
                    {formatDateTime(entry.at)} · администратор: {admin?.name || entry.adminUid}
                    {duration ? ` · срок: ${duration.label}` : ''}
                  </small>
                  {entry.reason && <small>Причина: {entry.reason}</small>}
                </div>
              </article>
            )
          }) : <EmptyRow>Записей пока нет.</EmptyRow>}
        </section>
      )}

      {section === 'settings' && (
        <form className={styles.settings} onSubmit={saveSupportDetails}>
          <label className={styles.label}>Реквизиты для поддержки (будут видны посетителям в подвале сайта)
            <textarea
              className={styles.textarea}
              rows="3"
              value={supportDraft}
              onChange={(event) => {
                setSupportDraft(event.target.value)
                setSupportMessage(null)
              }}
              placeholder="Название банка и номер счёта / карты"
            />
          </label>
          {supportMessage && (
            <p className={supportMessage.ok ? styles.success : styles.error} role="status">{supportMessage.text}</p>
          )}
          <div className={styles.rowActions}>
            <button type="submit" className={styles.primaryButton} disabled={supportSaving || supportDraft === supportDetails}>
              {supportSaving ? 'Сохраняем…' : 'Сохранить реквизиты'}
            </button>
            {supportDraft !== supportDetails && (
              <button type="button" className={styles.ghostButton} onClick={() => setSupportDraft(supportDetails)}>Отменить изменения</button>
            )}
          </div>
        </form>
      )}
    </section>
  )
}

export default AdminPanel
