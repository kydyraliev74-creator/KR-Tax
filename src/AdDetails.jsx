import { useState } from 'react'
import RouteMap from './RouteMap.jsx'

function AdDetails({ ad, photos, theme, onBack, onTripRequest }) {
  const [activePhoto, setActivePhoto] = useState(0)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [passengerName, setPassengerName] = useState('')
  const [passengerSeats, setPassengerSeats] = useState(1)
  const [paymentOption, setPaymentOption] = useState('half')
  const [bookingError, setBookingError] = useState('')
  const [bookingBusy, setBookingBusy] = useState(false)
  const phoneDigits = ad.phone.replace(/\D/g, '')
  const telegram = ad.telegram ? ad.telegram.replace(/^@/, '') : `+${phoneDigits}`
  const seatLimit = Math.max(1, Number(ad.seats) || 1)
  const priceMatch = ad.price.match(/\d[\d\s,]*/)
  const priceAmount = priceMatch ? Number(priceMatch[0].replace(/[^\d]/g, '')) : null
  const halfDeposit = priceAmount === null
    ? null
    : new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(priceAmount / 2)
  const bookingMessage = [
    'Здравствуйте! Хочу забронировать поездку.',
    passengerName.trim() ? `Имя: ${passengerName.trim()}` : '',
    `Маршрут: ${ad.from} — ${ad.to}`,
    `Дата и время: ${ad.date}, ${ad.time}`,
    `Автомобиль: ${ad.car}${ad.plate ? `, госномер ${ad.plate}` : ''}`,
    `Количество мест: ${passengerSeats}`,
    paymentOption === 'half'
      ? `Предлагаю внести предоплату 50%${halfDeposit === null ? '' : ` — ${halfDeposit} сом`}.`
      : 'Предлагаю договориться об оплате напрямую.',
    'Подтвердите, пожалуйста, наличие мест и условия бронирования.',
  ].filter(Boolean).join('\n')
  const whatsappBookingUrl = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(bookingMessage)}`
  const telegramBookingUrl = ad.telegram
    ? `https://t.me/${telegram}?text=${encodeURIComponent(bookingMessage)}`
    : ''

  async function startBooking() {
    setBookingBusy(true)
    setBookingError('')
    try {
      if (await onTripRequest(ad)) setBookingOpen(true)
    } catch (error) {
      setBookingError(error instanceof Error ? error.message : 'Не удалось сохранить запрос в Firebase.')
    } finally {
      setBookingBusy(false)
    }
  }

  return (
    <div className="app-shell detail-app-shell" data-theme={theme}>
      <section className="detail-map-section" aria-label="Маршрут поездки">
        <RouteMap from={ad.from} to={ad.to} oblast={ad.oblast} district={ad.district} />
        <button type="button" className="detail-back-button" onClick={onBack}>
          <span aria-hidden="true">←</span> К объявлениям
        </button>
        <div className="detail-map-route">
          <strong>{ad.from}</strong>
          <span aria-hidden="true">→</span>
          <strong>{ad.to}</strong>
        </div>
      </section>

      <main className="detail-content">
        <header className="detail-heading">
          <div>
            <p className="eyebrow">Информация о поездке</p>
            <h1>{ad.car}</h1>
          </div>
          <div className="detail-price">{ad.price}</div>
        </header>

        <div className="detail-grid">
          <section className="detail-panel detail-gallery-panel">
            <div className="detail-panel-heading">
              <h2>Фотографии автомобиля</h2>
              {photos.length > 0 && <span>{activePhoto + 1} из {photos.length}</span>}
            </div>
            {photos.length > 0 ? (
              <>
                <img
                  className="detail-main-photo"
                  src={photos[activePhoto]}
                  alt={`${ad.car}, фотография ${activePhoto + 1}`}
                />
                {photos.length > 1 && (
                  <div className="detail-thumbnails" aria-label="Другие фотографии автомобиля">
                    {photos.map((photo, index) => (
                      <button
                        key={`${ad.id}-photo-${index}`}
                        type="button"
                        aria-label={`Показать фотографию ${index + 1}`}
                        aria-pressed={activePhoto === index}
                        onClick={() => setActivePhoto(index)}
                      >
                        <img src={photo} alt="" />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="detail-no-photos">В этом объявлении фотографии не добавлены.</div>
            )}
          </section>

          <section className="detail-panel">
            <h2>Автомобиль</h2>
            <dl className="detail-list">
              <div><dt>Марка и модель</dt><dd>{ad.car}</dd></div>
              <div><dt>Государственный номер</dt><dd>{ad.plate || 'Не указан'}</dd></div>
            </dl>
            <h3>О машине</h3>
            <p className="detail-description">{ad.description || 'Водитель не добавил дополнительные сведения об автомобиле.'}</p>
          </section>

          <section className="detail-panel">
            <h2>Детали поездки</h2>
            <dl className="detail-list">
              <div><dt>Отправление</dt><dd>{ad.from}</dd></div>
              <div><dt>Назначение</dt><dd>{ad.to}</dd></div>
              {ad.oblast && <div><dt>Область</dt><dd>{ad.oblast}</dd></div>}
              {ad.district && <div><dt>Район</dt><dd>{ad.district}</dd></div>}
              <div><dt>Дата и время</dt><dd>{ad.date} · {ad.time}</dd></div>
              <div><dt>Свободные места</dt><dd>{ad.seats}</dd></div>
            </dl>
          </section>

          <section className="detail-panel detail-contact-panel">
            <h2>Связаться с водителем</h2>
            {!ad.owner && (
              <button type="button" className="booking-start-button" onClick={startBooking} disabled={bookingBusy}>
                {bookingBusy ? 'Отправляем запрос…' : 'Забронировать место'}
              </button>
            )}
            {bookingError && <p className="form-error" role="alert">{bookingError}</p>}
            {(ad.driverName || ad.driverPhoto) && (
              <div className="detail-driver-profile">
                {ad.driverPhoto && <img src={ad.driverPhoto} alt="" />}
                <span><small>Водитель</small><strong>{ad.driverName || 'Водитель KR Taxi'}</strong></span>
              </div>
            )}
            <a className="detail-phone" href={`tel:${ad.phone}`}>{ad.phone}</a>
            <a className="detail-contact-button" href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noreferrer">Написать в WhatsApp</a>
            <a className="detail-contact-button secondary" href={`https://t.me/${telegram}`} target="_blank" rel="noreferrer">Написать в Telegram</a>
          </section>
        </div>
      </main>

      {bookingOpen && (
        <div className="booking-backdrop" onMouseDown={() => setBookingOpen(false)}>
          <section
            className="booking-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="booking-modal-header">
              <div>
                <p className="eyebrow">Запрос водителю</p>
                <h2 id="booking-title">Забронировать поездку</h2>
              </div>
              <button type="button" className="close-button" onClick={() => setBookingOpen(false)} aria-label="Закрыть">×</button>
            </div>

            <p className="booking-route">{ad.from} <span aria-hidden="true">→</span> {ad.to}</p>
            <label className="booking-field">
              Ваше имя (необязательно)
              <input value={passengerName} onChange={(event) => setPassengerName(event.target.value)} placeholder="Как к вам обращаться" />
            </label>
            <label className="booking-field">
              Количество мест
              <input
                type="number"
                min="1"
                max={seatLimit}
                value={passengerSeats}
                onChange={(event) => setPassengerSeats(Math.min(seatLimit, Math.max(1, Number(event.target.value) || 1)))}
              />
              <span className="booking-hint">Свободно мест: {ad.seats}</span>
            </label>

            <fieldset className="booking-payment-options">
              <legend>Как договориться об оплате</legend>
              <label className={paymentOption === 'half' ? 'booking-payment-option selected' : 'booking-payment-option'}>
                <input type="radio" name="booking-payment" value="half" checked={paymentOption === 'half'} onChange={() => setPaymentOption('half')} />
                <span>
                  <strong>Предложить предоплату 50%</strong>
                  <small>{halfDeposit === null ? 'Попросите водителя подтвердить сумму.' : `Ориентировочно ${halfDeposit} сом из ${ad.price}.`}</small>
                </span>
              </label>
              <label className={paymentOption === 'agree' ? 'booking-payment-option selected' : 'booking-payment-option'}>
                <input type="radio" name="booking-payment" value="agree" checked={paymentOption === 'agree'} onChange={() => setPaymentOption('agree')} />
                <span>
                  <strong>Договориться напрямую</strong>
                  <small>Обсудить с водителем удобный способ и срок оплаты.</small>
                </span>
              </label>
            </fieldset>

            <div className="booking-actions">
              <a className="booking-messenger-button" href={whatsappBookingUrl} target="_blank" rel="noreferrer">
                Отправить запрос в WhatsApp
              </a>
              {telegramBookingUrl && (
                <a className="booking-messenger-button secondary" href={telegramBookingUrl} target="_blank" rel="noreferrer">
                  Отправить запрос в Telegram
                </a>
              )}
            </div>
            <p className="booking-note">Сообщение откроется у вас в мессенджере. Бронь подтвердит водитель; сайт не принимает оплату.</p>
          </section>
        </div>
      )}
    </div>
  )
}

export default AdDetails
