import { useMemo } from 'react'
import { getActiveBan } from '../bans.js'
import { LOG_ACTIONS, TRIP_STATUSES, daysAgoIso, shiftDay, toDate } from './adminUtils.js'

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

// Месяцы назад: [{ key: '2026-07', label: 'июл' }, …] — последние count месяцев.
function lastMonths(count) {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date()
    date.setDate(1)
    date.setMonth(date.getMonth() - (count - 1 - index))
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', ''),
    }
  })
}

// Все цифры и графики для раздела «Обзор» и счётчиков в меню.
export function useAdminStats({ ads, users, trips, reviews, adminLog, today, usersById }) {
  return useMemo(() => {
    const weekAgo = daysAgoIso(7)
    const twoWeeksAgo = daysAgoIso(14)
    const inLastWeek = (value) => String(value || '') >= weekAgo
    const inPrevWeek = (value) => String(value || '') >= twoWeeksAgo && String(value || '') < weekAgo
    const countRole = (role) => users.filter((user) => user.role === role).length
    const upcomingAds = ads.filter((ad) => ad.date >= today)
    const ratings = reviews.map((review) => Number(review.rating)).filter(Boolean)
    const yesterday = shiftDay(today, -1)

    const summary = {
      users: users.length,
      clients: countRole('client'),
      drivers: countRole('driver'),
      admins: countRole('admin'),
      banned: users.filter((user) => getActiveBan(user)).length,
      newUsers: users.filter((user) => inLastWeek(user.registeredAt)).length,
      prevNewUsers: users.filter((user) => inPrevWeek(user.registeredAt)).length,
      ads: ads.length,
      upcomingAds: upcomingAds.length,
      todayAds: ads.filter((ad) => ad.date === today).length,
      yesterdayAds: ads.filter((ad) => ad.date === yesterday).length,
      seats: upcomingAds.reduce((total, ad) => total + (Number(ad.seats) || 0), 0),
      trips: trips.length,
      newTrips: trips.filter((trip) => inLastWeek(trip.requestedAt)).length,
      prevNewTrips: trips.filter((trip) => inPrevWeek(trip.requestedAt)).length,
      pendingTrips: trips.filter((trip) => !trip.status || trip.status === TRIP_STATUSES[0]).length,
      reviews: reviews.length,
      avgRating: ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '—',
    }

    const months = lastMonths(8)
    const tripsByMonth = months.map((month) => ({
      label: month.label,
      value: trips.filter((trip) => String(trip.requestedAt || '').startsWith(month.key)).length,
    }))
    const usersByMonth = months.map((month) => ({
      label: month.label,
      value: users.filter((user) => String(user.registeredAt || '').startsWith(month.key)).length,
    }))

    // getDay(): 0 — воскресенье. Сдвигаем, чтобы неделя начиналась с понедельника.
    const byWeekday = WEEKDAYS.map((label, index) => ({
      label,
      value: ads.filter((ad) => (new Date(`${ad.date}T${ad.time || '00:00'}`).getDay() + 6) % 7 === index).length,
    }))

    const byHour = Array.from({ length: 24 }, (_, hour) => ({
      label: String(hour).padStart(2, '0'),
      value: ads.filter((ad) => Number(String(ad.time || '00:00').slice(0, 2)) === hour).length,
    }))

    const routeCounts = new Map()
    ads.forEach((ad) => {
      const key = `${ad.from} → ${ad.to}`
      const entry = routeCounts.get(key) || { route: key, count: 0, upcoming: 0, seats: 0 }
      entry.count += 1
      if (ad.date >= today) {
        entry.upcoming += 1
        entry.seats += Number(ad.seats) || 0
      }
      routeCounts.set(key, entry)
    })
    const topRoutes = [...routeCounts.values()].sort((a, b) => b.count - a.count).slice(0, 6)

    const driverCounts = new Map()
    ads.forEach((ad) => {
      const key = ad.ownerUid || ad.phone
      const owner = usersById.get(ad.ownerUid)
      const entry = driverCounts.get(key) || { key, name: ad.driverName || owner?.name || ad.phone, photo: ad.driverPhoto || owner?.photo || '', count: 0 }
      entry.count += 1
      driverCounts.set(key, entry)
    })
    const topDrivers = [...driverCounts.values()].sort((a, b) => b.count - a.count).slice(0, 5)

    // Лента «Последние события»: новые пользователи, запросы на поездки и действия админов.
    const events = [
      ...users.map((user) => ({
        id: `user-${user.id}`,
        icon: 'user',
        tone: 'green',
        title: `${user.name || 'Без имени'} — ${user.role === 'driver' ? 'новый водитель' : 'новый пользователь'}`,
        at: user.registeredAt,
      })),
      ...trips.map((trip) => ({
        id: `trip-${trip.id}`,
        icon: 'route',
        tone: 'yellow',
        title: `Запрос: ${trip.from} → ${trip.to}`,
        at: trip.requestedAt,
      })),
      ...adminLog.map((entry) => ({
        id: `log-${entry.id}`,
        icon: 'shield',
        tone: entry.action === 'ban' ? 'red' : 'blue',
        title: `${LOG_ACTIONS[entry.action] || entry.action}: ${usersById.get(entry.targetUid)?.name || 'профиль удалён'}`,
        at: entry.at,
      })),
    ]
      .filter((event) => toDate(event.at))
      .sort((a, b) => toDate(b.at) - toDate(a.at))
      .slice(0, 6)

    return { summary, tripsByMonth, usersByMonth, byWeekday, byHour, topRoutes, topDrivers, events }
  }, [ads, adminLog, reviews, today, trips, users, usersById])
}
