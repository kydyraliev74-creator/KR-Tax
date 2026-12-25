import { useState } from 'react'
import { t } from '../../shared/i18n/i18n.js'
import { TRIP_STATUS, TRIP_STATUS_TONE } from '../../shared/tripStatus.js'
import TripStatusBadge from '../../shared/ui/TripStatusBadge.jsx'

const TEXT = {
  [TRIP_STATUS.pending]: 'Водитель ещё не ответил. Как только он подтвердит — статус изменится.',
  [TRIP_STATUS.confirmed]: 'Водитель подтвердил бронь. Свяжитесь с ним, чтобы уточнить место встречи.',
}

// «Ваш запрос»: статус брони этой поездки и кнопка «Отменить запрос», пока водитель не ответил.
function BookingStatus({ trip, onCancel }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const status = trip.status || TRIP_STATUS.pending

  async function cancel() {
    if (!window.confirm(t('Отменить запрос на эту поездку?'))) return
    setBusy(true)
    setError('')
    try {
      await onCancel(trip)
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : t('Не удалось выполнить операцию.'))
      setBusy(false)
    }
  }

  return (
    <div className="booking-status" data-tone={TRIP_STATUS_TONE[status]}>
      <div className="booking-status-head">
        <strong>{t('Ваш запрос')}</strong>
        <TripStatusBadge status={status} />
      </div>
      <p>{t('Мест: {count}', { count: trip.seats || 1 })}{TEXT[status] ? ` · ${t(TEXT[status])}` : ''}</p>
      {status === TRIP_STATUS.pending && (
        <button type="button" className="sign-out-button" onClick={cancel} disabled={busy}>
          {busy ? t('Минутку…') : t('Отменить запрос')}
        </button>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  )
}

export default BookingStatus
