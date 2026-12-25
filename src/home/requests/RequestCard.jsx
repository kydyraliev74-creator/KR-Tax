import { useState } from 'react'
import Icon from '../../assets/components/svg/Icons.jsx'
import { formatDayLabel } from '../../shared/date.js'
import { t } from '../../shared/i18n/i18n.js'
import { placeName } from '../../shared/i18n/places.js'
import { plural } from '../../shared/text.js'
import ContactLinks from '../ContactLinks.jsx'

// Карточка «Ищу машину»: когда, откуда → куда, сколько мест, сколько готов заплатить, комментарий
// и кнопки связи. На своей карточке вместо связи — «Удалить».
function RequestCard({ request, today, mine, onDelete }) {
  const [busy, setBusy] = useState(false)
  const seats = Number(request.seats) || 1

  async function remove() {
    if (!window.confirm(t('Удалить ваше объявление «{route}»?', { route: `${placeName(request.from)} → ${placeName(request.to)}` }))) return
    setBusy(true)
    try {
      await onDelete(request)
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="request-card">
      <header className="request-card-top">
        <span className={request.date === today ? 'ad-when today' : 'ad-when'}>
          <Icon name="clock" size={15} />
          {formatDayLabel(request.date, today)}{request.time ? ` · ${request.time}` : ` · ${t('время гибкое')}`}
        </span>
        {request.demo && <span className="demo-badge">{t('Демо')}</span>}
        {mine && <span className="request-mine">{t('Ваше объявление')}</span>}
      </header>

      <h3 className="request-route">
        {placeName(request.from)}
        <Icon name="arrowRight" size={18} />
        {placeName(request.to)}
      </h3>

      <ul className="request-facts">
        <li><Icon name="users" size={16} />{seats} {plural(seats, 'место', 'места', 'мест')}</li>
        {request.price && <li><Icon name="wallet" size={16} />{request.price}</li>}
        <li><Icon name="user" size={16} />{request.ownerName || t('Пассажир')}</li>
      </ul>
      {request.comment && <p className="request-comment">{request.comment}</p>}

      {mine ? (
        <button type="button" className="sign-out-button" onClick={remove} disabled={busy}>
          <Icon name="trash" size={16} />{busy ? t('Удаляем…') : t('Удалить объявление')}
        </button>
      ) : (
        <ContactLinks phone={request.phone} />
      )}
    </article>
  )
}

export default RequestCard
