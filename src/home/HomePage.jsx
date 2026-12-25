import { useState } from 'react'
import { deleteDoc, doc } from 'firebase/firestore'
import { db } from '../firebase.jsx'
import { getErrorMessage } from '../utils.js'
import { TABS } from '../app/router/routes.js'
import { NewsFeed } from '../widgets/News/News.jsx'
import AdList from './AdList.jsx'
import DriverDashboard from './DriverDashboard.jsx'
import DriverRequests from './driver/DriverRequests.jsx'
import Hero from './Hero.jsx'
import HowItWorks from './HowItWorks.jsx'
import ResultsHeader from './ResultsHeader.jsx'
import SearchBox from './SearchBox.jsx'
import { useMyAdsStats, useVisibleAds } from './useAdListing.js'
import { t } from '../shared/i18n/i18n.js'
import { placeName } from '../shared/i18n/places.js'

const TITLES = {
  [TABS.today]: 'Поездки на сегодня',
  [TABS.byDate]: 'Все поездки по датам',
  [TABS.myAds]: 'Мои объявления',
}

// Главная (вкладки «Сегодня», «Все поездки», «Мои поездки»): поиск, список поездок,
// панель водителя, «Как это работает» и новости.
function HomePage({
  tab, ads, ratings, today, uid, isDriver, destination, onClearDestination, onOpenMap,
  search, onSearchChange, myAdsFilter, onMyAdsFilterChange,
  newsItems, newsError, onOpenAd, onAddAd, onEditAd, onShowAll, onError,
}) {
  const [openMenuId, setOpenMenuId] = useState(null)
  const visibleAds = useVisibleAds({ ads, tab, today, ownerUid: uid, myAdsFilter, destination, search })
  const myAdsStats = useMyAdsStats(ads, uid, today)
  const isMyAds = tab === TABS.myAds
  const destinationLabel = placeName(destination.settlement || destination.district || destination.oblast)

  async function deleteAd(ad) {
    if (!window.confirm(t('Удалить объявление «{route}»?', { route: `${placeName(ad.from)} → ${placeName(ad.to)}` }))) return
    try {
      await deleteDoc(doc(db, 'ads', String(ad.id)))
      setOpenMenuId(null)
      onError('')
    } catch (error) {
      onError(getErrorMessage(error))
    }
  }

  return (
    <div className="home-page">
      {isMyAds ? (
        isDriver && (
          <>
            <DriverDashboard
              stats={myAdsStats}
              filter={myAdsFilter}
              onFilterChange={onMyAdsFilterChange}
              onAdd={() => {
                setOpenMenuId(null)
                onAddAd()
              }}
            />
            <DriverRequests driverUid={uid} today={today} onError={onError} />
          </>
        )
      ) : (
        <Hero ads={ads} today={today} search={search} onSearchChange={onSearchChange} onOpenMap={onOpenMap} />
      )}

      <div className="page-section" id="trips">
        <ResultsHeader
          title={t(TITLES[tab])}
          count={visibleAds.length}
          destinationLabel={destinationLabel}
          onClearDestination={onClearDestination}
          search={search}
          onClearSearch={() => onSearchChange('')}
        />
        {isMyAds && <SearchBox compact search={search} onSearchChange={onSearchChange} />}
        <AdList
          ads={visibleAds}
          still={Boolean(search.trim())}
          today={today}
          ratings={ratings}
          editableUid={isMyAds ? uid : null}
          openMenuId={openMenuId}
          onOpenAd={onOpenAd}
          onToggleMenu={setOpenMenuId}
          onEdit={(ad) => {
            setOpenMenuId(null)
            onEditAd(ad)
          }}
          onDelete={deleteAd}
          emptyAction={
            isMyAds
              ? (isDriver ? { label: t('+ Добавить поездку'), onClick: onAddAd } : null)
              : tab === TABS.today ? { label: t('Смотреть все поездки'), onClick: onShowAll } : null
          }
        />
      </div>

      {tab === TABS.today && (
        <>
          <HowItWorks />
          <NewsFeed items={newsItems} error={newsError} />
        </>
      )}
    </div>
  )
}

export default HomePage
