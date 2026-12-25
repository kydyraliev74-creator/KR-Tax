import { useState } from 'react'
import Icon from '../assets/components/svg/Icons.jsx'
import { formatDayLabel } from '../shared/date.js'
import RatingBadge from '../shared/ui/RatingBadge.jsx'
import BookingModal from './details/BookingModal.jsx'
import BookingStatus from './details/BookingStatus.jsx'
import DriverReviews from './details/DriverReviews.jsx'
import DetailContactBar from './DetailContactBar.jsx'
import RouteMap from './RouteMap.jsx'
import { t } from '../shared/i18n/i18n.js'
import { placeName } from '../shared/i18n/places.js'

// Страница поездки: карта маршрута, фото машины, детали, водитель с рейтингом и отзывами, бронь.
// viewerUid — кто смотрит (своё объявление забронировать нельзя), myTrip — уже отправленный запрос,
// onCheckBooking(ad) — можно ли бронировать (вход, роль), onTripRequest(ad, details) — сохранить запрос.
function AdDetails({
  ad, photos, theme, viewerUid, viewerName, rating, myTrip, today,
  onBack, onCheckBooking, onTripRequest, onCancelTrip,
}) {
  const [activePhoto, setActivePhoto] = useState(0)
  const [bookingOpen, setBookingOpen] = useState(false)
  const phoneDigits = ad.phone.replace(/\D/g, '')
  const telegram = ad.telegram ? ad.telegram.replace(/^@/, '') : `+${phoneDigits}`
  const ownAd = Boolean(viewerUid) && ad.ownerUid === viewerUid
  const noSeats = (Number(ad.seats) || 0) <= 0
  const past = today && ad.date < today
  const canBook = !ownAd && !myTrip && !noSeats && !past

  function startBooking() {
    if (onCheckBooking(ad)) setBookingOpen(true)
  }

  return (
    <div className="app-shell detail-app-shell" data-theme={theme}>
      <section className="detail-map-section" aria-label={t('Маршрут поездки')}>
        <RouteMap from={ad.from} to={ad.to} oblast={ad.oblast} district={ad.district} />
        <button type="button" className="detail-back-button" onClick={onBack}>
          <Icon name="arrowLeft" size={18} /><span>{t('К поездкам')}</span>
        </button>
        <div className="detail-map-route">
          <strong>{placeName(ad.from)}</strong>
          <span aria-hidden="true">→</span>
          <strong>{placeName(ad.to)}</strong>
        </div>
      </section>

      <main className="detail-content">
        <header className="detail-heading">
          <div>
            <p className="eyebrow">{formatDayLabel(ad.date, today)} · {ad.time}{ad.demo ? ` · ${t('демо-объявление')}` : ''}</p>
            <h1>{placeName(ad.from)} → {placeName(ad.to)}</h1>
          </div>
          <div className="detail-price">{ad.price}</div>
        </header>

        <div className="detail-grid">
          <section className="detail-panel detail-gallery-panel">
            <div className="detail-panel-heading">
              <h2>{t('Фотографии автомобиля')}</h2>
              {photos.length > 0 && <span>{t('{current} из {total}', { current: activePhoto + 1, total: photos.length })}</span>}
            </div>
            {photos.length > 0 ? (
              <>
                <img
                  className="detail-main-photo"
                  src={photos[activePhoto]}
                  referrerPolicy="no-referrer"
                  alt={t('{car}, фотография {number}', { car: ad.car, number: activePhoto + 1 })}
                />
                {photos.length > 1 && (
                  <div className="detail-thumbnails" aria-label={t('Другие фотографии автомобиля')}>
                    {photos.map((photo, index) => (
                      <button
                        key={`${ad.id}-photo-${index}`}
                        type="button"
                        aria-label={t('Показать фотографию {number}', { number: index + 1 })}
                        aria-pressed={activePhoto === index}
                        onClick={() => setActivePhoto(index)}
                      >
                        <img src={photo} alt="" referrerPolicy="no-referrer" />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="detail-no-photos">{t('В этом объявлении фотографии не добавлены.')}</div>
            )}
          </section>

          <section className="detail-panel">
            <h2>{t('Автомобиль')}</h2>
            <dl className="detail-list">
              <div><dt>{t('Марка и модель')}</dt><dd>{ad.car}</dd></div>
              <div><dt>{t('Государственный номер')}</dt><dd>{ad.plate || t('Не указан')}</dd></div>
            </dl>
            <h3>{t('О машине')}</h3>
            <p className="detail-description">{ad.description || t('Водитель не добавил дополнительные сведения об автомобиле.')}</p>
          </section>

          <section className="detail-panel">
            <h2>{t('Детали поездки')}</h2>
            <dl className="detail-list">
              <div><dt>{t('Отправление')}</dt><dd>{placeName(ad.from)}</dd></div>
              <div><dt>{t('Назначение')}</dt><dd>{placeName(ad.to)}</dd></div>
              {ad.oblast && <div><dt>{t('Область')}</dt><dd>{placeName(ad.oblast)}</dd></div>}
              {ad.district && <div><dt>{t('Район')}</dt><dd>{placeName(ad.district)}</dd></div>}
              <div><dt>{t('Дата и время')}</dt><dd>{ad.date} · {ad.time}</dd></div>
              <div><dt>{t('Свободные места')}</dt><dd>{noSeats ? <span className="no-seats">{t('Мест нет')}</span> : ad.seats}</dd></div>
            </dl>
          </section>

          <section className="detail-panel detail-contact-panel">
            <h2>{t('Связаться с водителем')}</h2>
            <div className="detail-driver-profile">
              {ad.driverPhoto
                ? <img src={ad.driverPhoto} alt="" />
                : <span className="detail-driver-initial">{(ad.driverName || 'K').slice(0, 1)}</span>}
              <span>
                <small>{t('Водитель')}</small>
                <strong>{ad.driverName || t('Водитель KR Taxi')}</strong>
                <RatingBadge rating={rating} />
              </span>
            </div>

            {myTrip && <BookingStatus trip={myTrip} onCancel={onCancelTrip} />}
            {canBook && (
              <button type="button" className="booking-start-button" onClick={startBooking}>
                {t('Забронировать место')}
              </button>
            )}
            {!myTrip && !ownAd && (noSeats || past) && (
              <p className="booking-unavailable">{past ? t('Эта поездка уже прошла.') : t('Свободных мест не осталось.')}</p>
            )}
            {ownAd && <p className="booking-unavailable">{t('Это ваше объявление. Запросы пассажиров — в разделе «Мои поездки».')}</p>}

            <a className="detail-phone" href={`tel:${ad.phone}`}><Icon name="phone" size={22} /> {ad.phone}</a>
            <a className="detail-contact-button" href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noreferrer">{t('Написать в WhatsApp')}</a>
            <a className="detail-contact-button secondary" href={`https://t.me/${telegram}`} target="_blank" rel="noreferrer">{t('Написать в Telegram')}</a>
          </section>

          <DriverReviews rating={rating} />
        </div>
      </main>

      <DetailContactBar
        phone={ad.phone}
        whatsappUrl={`https://wa.me/${phoneDigits}`}
        canBook={canBook}
        busy={false}
        onBook={startBooking}
      />

      {bookingOpen && (
        <BookingModal
          ad={ad}
          defaultName={viewerName}
          onSubmit={(details) => onTripRequest(ad, details)}
          onClose={() => setBookingOpen(false)}
        />
      )}
    </div>
  )
}

export default AdDetails
