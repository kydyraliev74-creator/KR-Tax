import { useState } from 'react'
import Icon from '../../assets/components/svg/Icons.jsx'
import { useDriverRequests } from '../../hooks/useDriverRequests.js'
import { t } from '../../shared/i18n/i18n.js'
import { TRIP_STATUS } from '../../shared/tripStatus.js'
import DriverRequestCard from './DriverRequestCard.jsx'

// «Запросы пассажиров» в кабинете водителя: новые сверху, затем подтверждённые на будущие даты.
// Остальные (отклонённые, завершённые, прошедшие) — под кнопкой «Показать историю».
function DriverRequests({ driverUid, today, onError }) {
  const [showHistory, setShowHistory] = useState(false)
  const { requests, busyId, confirm, decline, complete } = useDriverRequests(driverUid, onError)

  const pending = requests.filter((trip) => (trip.status || TRIP_STATUS.pending) === TRIP_STATUS.pending && trip.date >= today)
  const confirmed = requests.filter((trip) => trip.status === TRIP_STATUS.confirmed && trip.date >= today)
  const shownIds = new Set([...pending, ...confirmed].map((trip) => trip.id))
  const history = requests.filter((trip) => !shownIds.has(trip.id))
  const list = showHistory ? [...pending, ...confirmed, ...history] : [...pending, ...confirmed]

  const declineWithConfirm = (trip) => {
    if (window.confirm(t('Отказать пассажиру {name}?', { name: trip.passengerName || t('Пассажир') }))) decline(trip)
  }

  return (
    <section className="driver-requests" aria-labelledby="driver-requests-title">
      <header className="driver-requests-header">
        <div>
          <h2 id="driver-requests-title">
            {t('Запросы пассажиров')}
            {pending.length > 0 && <span className="driver-requests-new">{t('{count} новых', { count: pending.length })}</span>}
          </h2>
          <p>{t('Подтвердите запрос — свободные места в объявлении уменьшатся сами, а пассажир увидит ответ.')}</p>
        </div>
        {history.length > 0 && (
          <button type="button" className="ghost-button" onClick={() => setShowHistory((value) => !value)}>
            <Icon name="history" size={16} />{showHistory ? t('Скрыть историю') : t('Показать историю ({count})', { count: history.length })}
          </button>
        )}
      </header>

      {list.length ? (
        <div className="driver-requests-list">
          {list.map((trip) => (
            <DriverRequestCard
              key={trip.id}
              trip={trip}
              today={today}
              busy={busyId === trip.id}
              onConfirm={confirm}
              onDecline={declineWithConfirm}
              onComplete={complete}
            />
          ))}
        </div>
      ) : (
        <p className="driver-requests-empty">{t('Новых запросов нет. Когда пассажир забронирует место в вашей поездке, запрос появится здесь.')}</p>
      )}
    </section>
  )
}

export default DriverRequests
