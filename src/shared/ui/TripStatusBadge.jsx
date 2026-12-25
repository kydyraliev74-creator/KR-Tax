import { t } from '../i18n/i18n.js'
import { TRIP_STATUS, TRIP_STATUS_TONE } from '../tripStatus.js'

// Цветной бейдж статуса брони: «Запрос отправлен», «Подтверждена», «Отклонена»…
function TripStatusBadge({ status = TRIP_STATUS.pending }) {
  return <span className="trip-status" data-tone={TRIP_STATUS_TONE[status] || 'muted'}>{t(status)}</span>
}

export default TripStatusBadge
