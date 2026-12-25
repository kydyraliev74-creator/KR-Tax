import Icon from '../../assets/components/svg/Icons.jsx'
import { formatDayLabel } from '../../shared/date.js'
import { t } from '../../shared/i18n/i18n.js'
import { placeName } from '../../shared/i18n/places.js'
import { plural } from '../../shared/text.js'
import { TRIP_STATUS } from '../../shared/tripStatus.js'
import TripStatusBadge from '../../shared/ui/TripStatusBadge.jsx'

function timeAgo(value) {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000)
  if (!Number.isFinite(minutes)) return ''
  if (minutes < 1) return t('только что')
  if (minutes < 60) return t('{count} мин назад', { count: minutes })
  const hours = Math.round(minutes / 60)
  if (hours < 24) return t('{count} ч назад', { count: hours })
  return new Date(value).toLocaleDateString()
}

// Один запрос пассажира в кабинете водителя: кто, сколько мест, на какую поездку,
// связь с пассажиром и кнопки «Подтвердить / Отказать» (или «Поездка состоялась»).
function DriverRequestCard({ trip, today, busy, onConfirm, onDecline, onComplete }) {
  const status = trip.status || TRIP_STATUS.pending
  const seats = Number(trip.seats) || 1
  const digits = String(trip.clientPhone || '').replace(/\D/g, '')

  return (
    <article className="driver-request" data-status={status === TRIP_STATUS.pending ? 'pending' : 'done'}>
      <div className="driver-request-main">
        <div className="driver-request-head">
          <strong>{trip.passengerName || t('Пассажир')}</strong>
          <TripStatusBadge status={status} />
        </div>
        <p className="driver-request-route">
          {placeName(trip.from)} → {placeName(trip.to)} · {formatDayLabel(trip.date, today)} · {trip.time}
        </p>
        <p className="driver-request-meta">
          <span><Icon name="seat" size={14} />{seats} {plural(seats, 'место', 'места', 'мест')}</span>
          {trip.requestedAt && <span><Icon name="clock" size={14} />{timeAgo(trip.requestedAt)}</span>}
        </p>
      </div>

      <div className="driver-request-actions">
        {trip.clientPhone && (
          <>
            <a className="call-button" href={`tel:${trip.clientPhone}`}><Icon name="phone" size={16} />{t('Позвонить')}</a>
            <a className="messenger-button whatsapp" href={`https://wa.me/${digits}`} target="_blank" rel="noreferrer" aria-label={t('Написать в WhatsApp')}>
              <Icon name="chat" size={17} />
            </a>
          </>
        )}
        {status === TRIP_STATUS.pending && (
          <>
            <button type="button" className="request-confirm" disabled={busy} onClick={() => onConfirm(trip)}>
              <Icon name="check" size={16} strokeWidth={2.4} />{t('Подтвердить')}
            </button>
            <button type="button" className="request-decline" disabled={busy} onClick={() => onDecline(trip)}>
              {t('Отказать')}
            </button>
          </>
        )}
        {status === TRIP_STATUS.confirmed && trip.date <= today && (
          <button type="button" className="ghost-button" disabled={busy} onClick={() => onComplete(trip)}>
            {t('Поездка состоялась')}
          </button>
        )}
      </div>
    </article>
  )
}

export default DriverRequestCard
