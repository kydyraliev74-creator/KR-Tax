import { useState } from 'react'
import EmptyState from '../../shared/ui/EmptyState.jsx'
import TripStatusBadge from '../../shared/ui/TripStatusBadge.jsx'
import { t } from '../../shared/i18n/i18n.js'
import { TRIP_STATUS } from '../../shared/tripStatus.js'
import HistoryCard from './HistoryCard.jsx'

// Вкладка «История поездок».
// Водитель видит свои прошедшие объявления, пассажир — свои запросы со статусом ответа водителя
// и может отменить запрос, пока водитель не ответил.
function HistoryPage({ isDriver, ads, trips, uid, today, onCancel }) {
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const pastAds = ads.filter((ad) => ad.ownerUid === uid && ad.date < today)
  const myTrips = trips
    .filter((trip) => trip.clientUid === uid)
    .sort((a, b) => String(b.requestedAt || '').localeCompare(String(a.requestedAt || '')))

  async function cancel(trip) {
    if (!window.confirm(t('Отменить запрос на эту поездку?'))) return
    setBusyId(trip.id)
    setError('')
    try {
      await onCancel(trip)
    } catch (cancelError) {
      setError(cancelError.message)
    } finally {
      setBusyId('')
    }
  }

  if (isDriver) {
    return (
      <section className="history-page">
        {pastAds.length
          ? pastAds.map((ad) => (
            <HistoryCard key={ad.id} {...ad}>{ad.car} · {t('поездка отмечена по дате объявления')}</HistoryCard>
          ))
          : <EmptyState title={t('Завершённых поездок пока нет')}>{t('История появится после даты опубликованной поездки.')}</EmptyState>}
      </section>
    )
  }

  return (
    <section className="history-page">
      {error && <p className="form-error" role="alert">{error}</p>}
      {myTrips.length
        ? myTrips.map((trip) => {
          const status = trip.status || TRIP_STATUS.pending
          return (
            <HistoryCard
              key={trip.id}
              {...trip}
              badge={<TripStatusBadge status={status} />}
              actions={status === TRIP_STATUS.pending && trip.date >= today && (
                <button type="button" className="sign-out-button" disabled={busyId === trip.id} onClick={() => cancel(trip)}>
                  {busyId === trip.id ? t('Минутку…') : t('Отменить запрос')}
                </button>
              )}
            >
              {t('Водитель')}: {trip.driverName} · <a href={`tel:${trip.driverPhone}`}>{trip.driverPhone}</a>
              {' · '}{t('Мест: {count}', { count: trip.seats || 1 })}
            </HistoryCard>
          )
        })
        : <EmptyState title={t('История поездок пока пуста')}>{t('Когда вы отправите запрос на бронирование, поездка появится здесь.')}</EmptyState>}
    </section>
  )
}

export default HistoryPage
