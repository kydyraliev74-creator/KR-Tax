import { lazy, Suspense, useRef, useState } from 'react'
import { signOut as firebaseSignOut } from 'firebase/auth'
import { doc, setDoc, updateDoc } from 'firebase/firestore'
import { auth, db } from '../firebase.jsx'
import { ADMIN_PATH } from '../admin/adminAccess.js'
import { describeBan } from '../admin/bans.js'
import { getAdPhotos, getErrorMessage } from '../utils.js'
import { locations } from '../shared/data/locations.js'
import { getToday } from '../shared/date.js'
import { cancelTripRequest, createTripRequest } from '../shared/tripActions.js'
import { isActiveTrip } from '../shared/tripStatus.js'
import LoadingScreen from '../shared/ui/LoadingScreen.jsx'
import { useBanWatch } from '../hooks/useBanWatch.js'
import { useIdleTimeout } from '../hooks/useIdleTimeout.js'
import { usePublicData } from '../hooks/usePublicData.js'
import { useSwipeNavigation } from '../hooks/useSwipeNavigation.js'
import { useTheme } from '../hooks/useTheme.js'
import { useUserActivity } from '../hooks/useUserActivity.js'
import AddAdButton from '../home/AddAdButton.jsx'
import AdFormModal from '../home/AdForm/AdFormModal.jsx'
import { useAdForm } from '../home/AdForm/useAdForm.js'
import { SMS_AUTH_ENABLED, useAuthFlow } from '../widgets/Auth/useAuthFlow.js'
import Layout from './layout/Layout.jsx'
import SwipeSlides from './layout/SwipeSlides.jsx'
import AccountRoute from './router/AccountRoute.jsx'
import AdminRoute from './router/AdminRoute.jsx'
import TabContent from './router/TabContent.jsx'
import { getNavTabs } from './router/navigation.js'
import { ADMIN_IDLE_MINUTES, TABS, isAdminPath, isListingTab } from './router/routes.js'
import { usePathname } from './router/usePathname.js'
import './App.scss'
import { t, useLanguage } from '../shared/i18n/i18n.js'

const AdDetails = lazy(() => import('../home/AdDetails.jsx'))
const AiChat = lazy(() => import('../widgets/AiChat/AiChat.jsx'))

const NO_DESTINATION = { oblast: '', district: '', settlement: '' }

// Корень приложения: связывает данные Firebase, аккаунт, вкладки и страницы.
// Разметка разнесена по папкам: app/layout (каркас), app/router (вкладки и /admin),
// home (главная), widgets (остальные разделы), shared (общие детали).
function App() {
  const { theme, toggleTheme } = useTheme()
  // При смене языка перерисовывается весь сайт.
  useLanguage()
  // ads/newsItems — с демо-данными (если демо-режим включён), realAds/realNews — только из Firestore.
  const {
    ads, realAds, realNews, realRequests, rideRequests, ratings,
    supportDetails, newsItems, newsError, dataError, setDataError, dataLoading,
  } = usePublicData()

  const [activeTab, setActiveTab] = useState(TABS.today)
  const [slideDirection, setSlideDirection] = useState(0)
  const [myAdsFilter, setMyAdsFilter] = useState('all')
  const [destination, setDestination] = useState(NO_DESTINATION)
  const [search, setSearch] = useState('')
  const [selectedAdId, setSelectedAdId] = useState(null)
  // Открыта ли карта «Куда ехать?» (кнопка в шапке и в поиске на главной).
  const [mapOpen, setMapOpen] = useState(false)
  // Где был список, когда открыли поездку: после «Назад» возвращаемся на то же место.
  const listScrollRef = useRef(0)
  // uid администратора, который ввёл пароль на /admin. Хранится только в памяти:
  // после перезагрузки страницы или выхода пароль спросят снова.
  const [adminUnlockedUid, setAdminUnlockedUid] = useState(null)
  const [adminLockNotice, setAdminLockNotice] = useState('')
  // Профиль пользователя, открытого админом через «Открыть как пользователь» (или null).
  const [viewAsUser, setViewAsUser] = useState(null)
  const [banNotice, setBanNotice] = useState('')

  const account = useAuthFlow({
    onHome: () => setActiveTab(TABS.today),
    onError: setDataError,
    onSignedOut: () => {
      setViewAsUser(null)
      setAdminUnlockedUid(null)
    },
  })
  const { firebaseUser, currentUser, setCurrentUser, openAccount } = account
  const firebaseUid = firebaseUser?.uid
  // Настоящий админ определяется по своему аккаунту, а не по открытому профилю.
  const isAdmin = currentUser?.role === 'admin'
  // От чьего имени показывается сайт: обычно — свой профиль, в режиме просмотра — выбранного пользователя.
  const actingUser = viewAsUser || currentUser
  const actingUid = viewAsUser ? viewAsUser.id : firebaseUid
  const role = actingUser?.role || 'guest'
  const isDriver = role === 'driver'
  const today = getToday()

  const { trips, reviews } = useUserActivity(actingUser ? actingUid : null, setDataError)

  // Ушли со страницы /admin кнопкой «назад» — панель закрывается, при возврате пароль спросят снова.
  const { pathname, goTo } = usePathname({
    onPopState: (path) => {
      // Вернулись в админку — режим «Открыть как пользователь» заканчивается.
      if (isAdminPath(path)) setViewAsUser(null)
      else setAdminUnlockedUid(null)
    },
  })

  // Автоблокировка админ-панели при бездействии (компьютер оставили открытым).
  useIdleTimeout(Boolean(adminUnlockedUid), ADMIN_IDLE_MINUTES, () => {
    setAdminUnlockedUid(null)
    setViewAsUser(null)
    setAdminLockNotice(`Панель закрыта: не было действий ${ADMIN_IDLE_MINUTES} минут. Введите пароль снова.`)
  })

  // Если администратор заблокировал аккаунт — сразу выходим и показываем причину и срок.
  useBanWatch(firebaseUid, (ban) => {
    setBanNotice(describeBan(ban))
    setActiveTab(TABS.today)
    firebaseSignOut(auth).catch(() => {})
  })

  const adForm = useAdForm({
    owner: actingUser,
    ownerUid: actingUid,
    onSaved: () => {
      setActiveTab(TABS.myAds)
      setMyAdsFilter('all')
    },
  })

  const navTabs = getNavTabs(role, Boolean(actingUser))
  const navIndex = navTabs.indexOf(activeTab)

  // Смена раздела с направлением анимации (вправо/влево по порядку меню).
  function changeTab(nextTab) {
    const from = navTabs.indexOf(activeTab)
    const to = navTabs.indexOf(nextTab)
    setSlideDirection(from >= 0 && to >= 0 ? Math.sign(to - from) : 0)
    setActiveTab(nextTab)
    // Новый раздел открывается с начала (важно на телефоне, когда меню внизу).
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const swipe = useSwipeNavigation({
    enabled: navIndex >= 0 && !adForm.open && !account.modal.open && !mapOpen,
    onNext: () => {
      if (navIndex >= 0 && navIndex < navTabs.length - 1) changeTab(navTabs[navIndex + 1])
    },
    onPrev: () => {
      if (navIndex > 0) changeTab(navTabs[navIndex - 1])
    },
  })

  function navigate(path) {
    if (!isAdminPath(path)) setAdminUnlockedUid(null)
    goTo(path)
  }

  // «Открыть как пользователь»: админ остаётся в своём аккаунте, но сайт показывается
  // от имени выбранного пользователя (его объявления, поездки, профиль). Пароль пользователя не нужен.
  // Панель остаётся открытой, чтобы вернуться в неё без пароля (но действует автоблокировка).
  function startViewAs(user) {
    setViewAsUser({ ...user, id: user.id })
    setSelectedAdId(null)
    setActiveTab(user.role === 'driver' ? TABS.myAds : TABS.today)
    goTo('/')
  }

  function leaveViewAs() {
    setViewAsUser(null)
    setActiveTab(TABS.today)
    navigate(ADMIN_PATH)
  }

  function openAd(id) {
    listScrollRef.current = window.scrollY
    setSelectedAdId(id)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function closeAd() {
    setSelectedAdId(null)
    requestAnimationFrame(() => window.scrollTo({ top: listScrollRef.current, behavior: 'instant' }))
  }

  async function updateProfile(name, photo) {
    const updatedUser = { ...actingUser, name: name.trim(), photo: photo || '' }
    await updateDoc(doc(db, 'users', actingUid), { name: updatedUser.name, photo: updatedUser.photo })
    if (viewAsUser) setViewAsUser(updatedUser)
    else setCurrentUser(updatedUser)
  }

  function openAddModal() {
    if (!isDriver) {
      openAccount()
      return
    }
    adForm.openNew()
  }

  // Перед открытием окна брони: гостя ведём на вход, водителю объясняем, что бронирует пассажир.
  function checkBooking() {
    if (!actingUser) {
      setSelectedAdId(null)
      openAccount()
      return false
    }
    if (actingUser.role !== 'client') {
      window.alert(t('Забронировать поездку может только клиент.'))
      return false
    }
    return true
  }

  function requestTrip(ad, details) {
    return createTripRequest({ ad, client: actingUser, clientUid: actingUid, ...details })
  }

  async function saveReview(trip, { rating, comment }) {
    if (viewAsUser) {
      throw new Error(t('В режиме просмотра нельзя оставлять отзывы от имени пользователя.'))
    }
    if (!firebaseUser || !currentUser || currentUser.role !== 'client') {
      throw new Error(t('Войти как клиент можно в настройках аккаунта.'))
    }
    try {
      // driverUid — чей это отзыв (по нему считается рейтинг), clientName — имя в списке отзывов.
      await setDoc(doc(db, 'reviews', trip.id), {
        tripId: trip.id,
        clientUid: firebaseUser.uid,
        clientName: String(currentUser.name || '').trim().split(/\s+/)[0].slice(0, 40),
        driverUid: trip.driverUid || '',
        rating,
        comment,
        createdAt: new Date().toISOString(),
      })
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error })
    }
  }

  if (!account.authReady) {
    return <LoadingScreen>{t('Подключаем аккаунт…')}</LoadingScreen>
  }

  const selectedAd = ads.find((ad) => ad.id === selectedAdId)
  if (selectedAd) {
    const myTrip = trips.find((trip) => trip.clientUid === actingUid && String(trip.adId) === String(selectedAd.id) && isActiveTrip(trip))
    return (
      <Suspense fallback={<LoadingScreen>{t('Загружаем объявление…')}</LoadingScreen>}>
        <AdDetails
          key={selectedAd.id}
          ad={selectedAd}
          photos={getAdPhotos(selectedAd)}
          theme={theme}
          today={today}
          viewerUid={actingUid}
          viewerName={actingUser?.name}
          rating={ratings[selectedAd.ownerUid]}
          myTrip={myTrip}
          onBack={closeAd}
          onCheckBooking={checkBooking}
          onTripRequest={requestTrip}
          onCancelTrip={cancelTripRequest}
        />
      </Suspense>
    )
  }

  // Служебный адрес /admin: сначала пароль администратора, затем панель.
  if (isAdminPath(pathname)) {
    const passwordEntered = Boolean(adminUnlockedUid) && adminUnlockedUid === firebaseUid
    return (
      <AdminRoute
        theme={theme}
        unlocked={isAdmin && passwordEntered}
        loadingProfile={passwordEntered && !currentUser}
        profileError={account.profileError}
        gateProps={{
          firebaseUser,
          isAdmin,
          notice: adminLockNotice,
          onUnlock: (uid, profile) => {
            setAdminLockNotice('')
            setAdminUnlockedUid(uid)
            if (profile?.role === 'admin') setCurrentUser(profile)
          },
          onExit: () => navigate('/'),
        }}
        panelProps={{
          ads: realAds,
          today,
          currentUser,
          supportDetails,
          newsItems: realNews,
          rideRequests: realRequests,
          onOpenAd: setSelectedAdId,
          onViewAs: startViewAs,
          onExit: () => navigate('/'),
        }}
      />
    )
  }

  // Вход, регистрация и настройка профиля — отдельная страница вместо сайта.
  if (account.modal.open) {
    return <AccountRoute theme={theme} modal={account.modal} smsEnabled={SMS_AUTH_ENABLED} />
  }

  const listing = isListingTab(activeTab)

  return (
    <Layout
      theme={theme}
      headerProps={{
        activeTab,
        onTabChange: changeTab,
        locations,
        ads,
        selectedOblast: destination.oblast,
        selectedDistrict: destination.district,
        selectedSettlement: destination.settlement,
        onOblastChange: (oblast) => setDestination({ oblast, district: '', settlement: '' }),
        onDistrictChange: (district) => setDestination((current) => ({ ...current, district, settlement: '' })),
        onSettlementChange: (settlement) => setDestination((current) => ({ ...current, settlement })),
        onClearDestination: () => setDestination(NO_DESTINATION),
        mapOpen,
        onMapOpenChange: setMapOpen,
        onThemeToggle: toggleTheme,
        role,
        user: actingUser,
        onAccountClick: openAccount,
        onSignOut: viewAsUser ? leaveViewAs : account.signOut,
      }}
      footerProps={{
        supportDetails,
        user: actingUser,
        onNavigate: setActiveTab,
        onOpenAccount: openAccount,
      }}
      viewAsUser={viewAsUser}
      onLeaveViewAs={leaveViewAs}
      banNotice={banNotice}
      onCloseBanNotice={() => setBanNotice('')}
      dataLoading={dataLoading}
      dataError={dataError}
      mainProps={swipe.handlers}
      overlays={(
        <>
          {isDriver && listing && <AddAdButton onClick={openAddModal} />}
          {adForm.open && <AdFormModal form={adForm} driverPhone={actingUser.phone} today={today} />}
          <Suspense fallback={null}>
            <AiChat user={currentUser} theme={theme} ads={ads} today={today} raised={isDriver && listing} onOpenAd={openAd} />
          </Suspense>
        </>
      )}
    >
      <SwipeSlides
        activeTab={activeTab}
        direction={slideDirection}
        contentRef={swipe.contentRef}
      >
        <TabContent
          tab={activeTab}
          user={actingUser}
          userKey={actingUid}
          homeProps={{
            ads,
            ratings,
            today,
            uid: actingUid,
            isDriver,
            destination,
            onClearDestination: () => setDestination(NO_DESTINATION),
            onOpenMap: () => setMapOpen(true),
            onShowAll: () => changeTab(TABS.byDate),
            search,
            onSearchChange: setSearch,
            myAdsFilter,
            onMyAdsFilterChange: setMyAdsFilter,
            newsItems,
            newsError,
            onOpenAd: openAd,
            onAddAd: openAddModal,
            onEditAd: adForm.openEdit,
            onError: setDataError,
          }}
          requestsProps={{ requests: rideRequests, today, user: actingUser, uid: actingUid, onOpenAccount: openAccount, onError: setDataError }}
          historyProps={{ isDriver, ads, trips, uid: actingUid, today, onCancel: cancelTripRequest }}
          profileProps={{ user: actingUser, onSave: updateProfile }}
          accountProps={{ onNavigate: changeTab, onSignOut: viewAsUser ? leaveViewAs : account.signOut }}
          reviewsProps={{ trips, reviews, today, onSave: saveReview }}
        />
      </SwipeSlides>
    </Layout>
  )
}

export default App
