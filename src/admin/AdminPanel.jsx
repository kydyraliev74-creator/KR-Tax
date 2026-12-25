import { useMemo, useState } from 'react'
import { NewsManagement } from '../widgets/News/News.jsx'
import { compressNewsPhoto } from '../utils.js'
import AdminSidebar from './panel/AdminSidebar.jsx'
import AdminTopbar from './panel/AdminTopbar.jsx'
import { SECTIONS } from './panel/adminUtils.js'
import OverviewSection from './panel/overview/OverviewSection.jsx'
import AdsSection from './panel/sections/AdsSection.jsx'
import LogSection from './panel/sections/LogSection.jsx'
import ReviewsSection from './panel/sections/ReviewsSection.jsx'
import RideRequestsSection from './panel/sections/RideRequestsSection.jsx'
import SettingsSection from './panel/sections/SettingsSection.jsx'
import TripsSection from './panel/sections/TripsSection.jsx'
import UsersSection from './panel/sections/UsersSection.jsx'
import { useAdminActions } from './panel/useAdminActions.js'
import { useAdminData } from './panel/useAdminData.js'
import { useAdminStats } from './panel/useAdminStats.js'
import styles from './panel/admin.module.scss'

// Поиск в верхней строке работает в этих разделах (у каждого раздела свой текст поиска).
const SEARCH_PLACEHOLDERS = {
  ads: 'Маршрут, авто, госномер, телефон…',
  users: 'Имя, телефон, email или ID…',
  trips: 'Маршрут, водитель, клиент, телефон…',
  requests: 'Маршрут, имя, телефон…',
}

// Админ-панель (/admin): боковое меню, верхняя строка и выбранный раздел.
// Данные — useAdminData, цифры и графики — useAdminStats, действия — useAdminActions,
// разделы — папка panel/ (overview и sections).
function AdminPanel({ ads, rideRequests = [], today, currentUser, supportDetails, newsItems, onOpenAd, onViewAs, onExit }) {
  const [section, setSection] = useState('overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [searches, setSearches] = useState({ ads: '', users: '', trips: '', requests: '' })

  const { users, trips, reviews, adminLog, loadError, logError } = useAdminData()
  const usersById = useMemo(() => new Map(users.map((user) => [user.id, user])), [users])
  const tripsById = useMemo(() => new Map(trips.map((trip) => [trip.id, trip])), [trips])
  const stats = useAdminStats({ ads, users, trips, reviews, adminLog, today, usersById })
  const actions = useAdminActions({ ads, today, currentUser, onViewAs })
  const { summary } = stats

  const meta = SECTIONS.find((item) => item.id === section)
  const search = searches[section] ?? null
  const counts = {
    ads: summary.upcomingAds,
    users: summary.users,
    trips: summary.pendingTrips,
    requests: rideRequests.length,
    reviews: summary.reviews,
    news: newsItems.length,
  }

  function selectSection(id) {
    setSection(id)
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className={styles.shell}>
      <AdminSidebar
        section={section}
        counts={counts}
        currentUser={currentUser}
        open={menuOpen}
        onSelect={selectSection}
        onClose={() => setMenuOpen(false)}
        onExit={onExit}
      />

      <main className={styles.main}>
        <AdminTopbar
          sectionLabel={meta.label}
          search={search}
          searchPlaceholder={SEARCH_PLACEHOLDERS[section]}
          onSearch={(value) => setSearches((current) => ({ ...current, [section]: value }))}
          onOpenMenu={() => setMenuOpen(true)}
        />

        <header className={styles.pageHeader}>
          <h1>{meta.label}</h1>
          <p>{meta.description}</p>
        </header>

        {loadError && <p className={styles.error} role="alert">{loadError}</p>}
        {actions.actionError && <p className={styles.error} role="alert">{actions.actionError}</p>}

        <div className={styles.sectionBody} key={section}>
          {section === 'overview' && <OverviewSection stats={stats} />}
          {section === 'ads' && (
            <AdsSection ads={ads} today={today} search={searches.ads} summary={summary} actions={actions} onOpenAd={onOpenAd} />
          )}
          {section === 'users' && (
            <UsersSection
              users={users}
              ads={ads}
              trips={trips}
              today={today}
              search={searches.users}
              summary={summary}
              currentUser={currentUser}
              actions={actions}
            />
          )}
          {section === 'trips' && (
            <TripsSection trips={trips} today={today} search={searches.trips} usersById={usersById} actions={actions} />
          )}
          {section === 'requests' && <RideRequestsSection requests={rideRequests} today={today} search={searches.requests} />}
          {section === 'reviews' && (
            <ReviewsSection reviews={reviews} avgRating={summary.avgRating} tripsById={tripsById} usersById={usersById} actions={actions} />
          )}
          {section === 'news' && (
            <div className={styles.newsWrap}>
              <NewsManagement
                items={newsItems}
                today={today}
                onSave={actions.saveNewsItem}
                onDelete={actions.deleteNewsItem}
                compressPhoto={compressNewsPhoto}
              />
            </div>
          )}
          {section === 'log' && <LogSection adminLog={adminLog} logError={logError} usersById={usersById} />}
          {section === 'settings' && <SettingsSection supportDetails={supportDetails} onSave={actions.saveSupportDetails} />}
        </div>
      </main>
    </div>
  )
}

export default AdminPanel
