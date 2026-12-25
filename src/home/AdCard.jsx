import Icon from '../assets/components/svg/Icons.jsx'
import { formatDayLabel } from '../shared/date.js'
import { getAdPhotos } from '../utils.js'
import AdCardMenu from './AdCardMenu.jsx'
import AdRoute from './AdRoute.jsx'
import ContactLinks from './ContactLinks.jsx'
import RatingBadge from '../shared/ui/RatingBadge.jsx'
import { t } from '../shared/i18n/i18n.js'
import { placeName } from '../shared/i18n/places.js'

// Свет «фонарика» под курсором: координаты мыши → CSS-переменные --mx/--my.
function trackPointer(event) {
  const box = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--mx', `${event.clientX - box.left}px`)
  event.currentTarget.style.setProperty('--my', `${event.clientY - box.top}px`)
}

// Карточка поездки как «профиль»: сверху баннер — фото машины, на его краю —
// круглый аватар водителя, ниже маршрут, машина и кнопки связи.
// Клик по карточке открывает подробности (кроме ссылок и кнопок внутри).
function AdCard({ ad, index = 0, today, rating, editable, menuOpen, onOpen, onToggleMenu, onEdit, onDelete }) {
  const photo = getAdPhotos(ad)[0]
  const past = today && ad.date < today
  const driverName = ad.driverName || t('Водитель')
  const noSeats = (Number(ad.seats) || 0) <= 0
  return (
    <article
      className={past ? 'ad-card past' : 'ad-card'}
      style={{ '--i': Math.min(index, 12) }}
      role="button"
      tabIndex={0}
      aria-label={t('Подробнее о поездке {from} — {to}, {date} в {time}, {price}', { from: placeName(ad.from), to: placeName(ad.to), date: ad.date, time: ad.time, price: ad.price })}
      onPointerMove={trackPointer}
      onClick={(event) => {
        if (event.target.closest('a, button')) return
        onOpen(ad.id)
      }}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          onOpen(ad.id)
        }
      }}
    >
      <div className="ad-banner">
        {photo
          ? <img src={photo} alt={t('Автомобиль {car}', { car: ad.car })} loading="lazy" referrerPolicy="no-referrer" />
          : <span className="ad-banner-empty"><Icon name="car" size={40} strokeWidth={1.4} /></span>}
        <span className={ad.date === today ? 'ad-when today' : 'ad-when'}>
          <Icon name="clock" size={15} />
          {formatDayLabel(ad.date, today)} · {ad.time}
        </span>
        {ad.demo && <span className="demo-badge">{t('Демо')}</span>}
        {editable && (
          <AdCardMenu car={ad.car} open={menuOpen} onToggle={onToggleMenu} onEdit={() => onEdit(ad)} onDelete={() => onDelete(ad)} />
        )}
        <span className="price">{ad.price}</span>
      </div>

      <div className="ad-driver">
        <span className="ad-avatar">
          {ad.driverPhoto ? <img src={ad.driverPhoto} alt="" /> : <span>{driverName.slice(0, 1)}</span>}
        </span>
        <span className="ad-driver-text">
          <b>{driverName}</b>
          <RatingBadge rating={rating} compact />
          <small>{ad.car}{ad.plate ? ` · ${ad.plate}` : ''}</small>
        </span>
        {noSeats ? (
          <span className="ad-seats ad-seats-none">{t('Мест нет')}</span>
        ) : (
          <span className="ad-seats" title={t('Свободные места')}>
            <Icon name="seat" size={16} />{ad.seats}
          </span>
        )}
      </div>

      <div className="ad-card-body">
        <AdRoute from={ad.from} to={ad.to} />
        <ContactLinks phone={ad.phone} telegram={ad.telegram} />
      </div>
    </article>
  )
}

export default AdCard
