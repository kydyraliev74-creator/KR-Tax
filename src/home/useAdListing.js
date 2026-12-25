import { useMemo } from 'react'
import { OTHER_LOCATION } from '../shared/data/locations.js'
import { TABS } from '../app/router/routes.js'
import { transliterate } from '../shared/i18n/places.js'

// Объявления для текущей вкладки с учётом маршрута «Куда ехать?», поиска и фильтра водителя.
export function useVisibleAds({ ads, tab, today, ownerUid, myAdsFilter, destination, search }) {
  return useMemo(() => {
    let result = [...ads]
    if (tab === TABS.today) result = result.filter((ad) => ad.date === today)
    if (tab === TABS.byDate) result.sort((a, b) => a.date.localeCompare(b.date))
    if (tab === TABS.myAds) {
      result = result.filter((ad) => ad.ownerUid === ownerUid)
      if (myAdsFilter === 'upcoming') result = result.filter((ad) => ad.date >= today)
      if (myAdsFilter === 'completed') result = result.filter((ad) => ad.date < today)
    }

    const { oblast, district, settlement } = destination
    if (oblast && oblast !== OTHER_LOCATION) result = result.filter((ad) => ad.oblast === oblast)
    if (district && district !== OTHER_LOCATION) result = result.filter((ad) => ad.district === district)
    if (settlement && settlement !== OTHER_LOCATION) result = result.filter((ad) => ad.to === settlement)

    const needle = search.trim().toLowerCase()
    if (needle) {
      // Ищем и по-русски, и латиницей («Bishkek» найдёт «Бишкек»).
      result = result.filter((ad) => {
        const text = `${ad.from} ${ad.to} ${ad.oblast} ${ad.district} ${ad.car}`
        return `${text} ${transliterate(text)}`.toLowerCase().includes(needle)
      })
    }
    return result
  }, [ads, tab, today, ownerUid, myAdsFilter, destination, search])
}

// Сводка для панели водителя: всего / предстоящие / завершённые / свободные места.
export function useMyAdsStats(ads, ownerUid, today) {
  return useMemo(() => {
    const ownedAds = ads.filter((ad) => ad.ownerUid === ownerUid)
    const upcomingAds = ownedAds.filter((ad) => ad.date >= today)
    return {
      total: ownedAds.length,
      upcoming: upcomingAds.length,
      completed: ownedAds.length - upcomingAds.length,
      availableSeats: upcomingAds.reduce((total, ad) => total + (Number(ad.seats) || 0), 0),
    }
  }, [ads, ownerUid, today])
}
