import { useState } from 'react'
import Icon from '../../assets/components/svg/Icons.jsx'
import { getLocale, t } from '../../shared/i18n/i18n.js'
import { placeName } from '../../shared/i18n/places.js'
import Modal from '../../shared/ui/Modal.jsx'

// Окно «Забронировать поездку».
// Шаг 1: имя, число мест, способ оплаты → «Отправить запрос водителю» (запрос сохраняется на сайте,
// водитель видит его в кабинете). Шаг 2: «Запрос отправлен» + можно сразу написать водителю в мессенджер.
// onSubmit({ passengerName, seats }) — сохраняет запрос (Promise).
function BookingModal({ ad, defaultName, onSubmit, onClose }) {
  const [passengerName, setPassengerName] = useState(defaultName || '')
  const [seats, setSeats] = useState(1)
  const [paymentOption, setPaymentOption] = useState('agree')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const seatLimit = Math.max(1, Number(ad.seats) || 1)
  const phoneDigits = ad.phone.replace(/\D/g, '')
  const priceMatch = ad.price.match(/\d[\d\s,]*/)
  const priceAmount = priceMatch ? Number(priceMatch[0].replace(/[^\d]/g, '')) : null
  const halfDeposit = priceAmount === null
    ? null
    : new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 0 }).format((priceAmount * seats) / 2)

  const message = [
    t('Здравствуйте! Хочу забронировать поездку.'),
    passengerName.trim() ? t('Имя: {name}', { name: passengerName.trim() }) : '',
    t('Маршрут: {from} — {to}', { from: ad.from, to: ad.to }),
    t('Дата и время: {date}, {time}', { date: ad.date, time: ad.time }),
    t('Автомобиль: {car}', { car: ad.plate ? t('{car}, госномер {plate}', { car: ad.car, plate: ad.plate }) : ad.car }),
    t('Количество мест: {count}', { count: seats }),
    paymentOption !== 'half'
      ? t('Предлагаю договориться об оплате напрямую.')
      : halfDeposit === null
        ? t('Предлагаю внести предоплату 50%.')
        : t('Предлагаю внести предоплату 50% — {amount} сом.', { amount: halfDeposit }),
    t('Запрос также отправлен через сайт KR Taxi.'),
  ].filter(Boolean).join('\n')
  const whatsappUrl = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`
  const telegramUrl = `https://t.me/${ad.telegram ? ad.telegram.replace(/^@/, '') : `+${phoneDigits}`}?text=${encodeURIComponent(message)}`

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onSubmit({ passengerName: passengerName.trim().slice(0, 60), seats })
      setSent(true)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t('Не удалось сохранить запрос.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal id="booking" eyebrow={t('Запрос водителю')} title={sent ? t('Запрос отправлен') : t('Забронировать поездку')} onClose={onClose} closeDisabled={busy} className="booking-dialog">
      <p className="booking-route">{placeName(ad.from)} <span aria-hidden="true">→</span> {placeName(ad.to)} · {ad.date} · {ad.time}</p>

      {sent ? (
        <div className="booking-done">
          <span className="booking-done-icon"><Icon name="check" size={28} strokeWidth={2.4} /></span>
          <p>{t('Водитель увидит запрос в своём кабинете и подтвердит его. Ответ появится у вас в «Истории поездок».')}</p>
          {ad.demo && <p className="booking-note">{t('Это демо-объявление: запрос не сохраняется.')}</p>}
          <p className="booking-hint">{t('Чтобы ускорить ответ, можно сразу написать водителю:')}</p>
          <div className="booking-actions">
            <a className="booking-messenger-button" href={whatsappUrl} target="_blank" rel="noreferrer">{t('Написать в WhatsApp')}</a>
            <a className="booking-messenger-button secondary" href={telegramUrl} target="_blank" rel="noreferrer">{t('Написать в Telegram')}</a>
          </div>
          <button type="button" className="ghost-button" onClick={onClose}>{t('Готово')}</button>
        </div>
      ) : (
        <form className="booking-form" onSubmit={submit}>
          <label className="booking-field">
            {t('Ваше имя (необязательно)')}
            <input value={passengerName} maxLength={60} onChange={(event) => setPassengerName(event.target.value)} placeholder={t('Как к вам обращаться')} />
          </label>

          <div className="booking-field">
            <span>{t('Количество мест')}</span>
            <div className="seat-stepper">
              <button type="button" onClick={() => setSeats((value) => Math.max(1, value - 1))} disabled={seats <= 1} aria-label={t('Меньше мест')}>−</button>
              <output aria-live="polite">{seats}</output>
              <button type="button" onClick={() => setSeats((value) => Math.min(seatLimit, value + 1))} disabled={seats >= seatLimit} aria-label={t('Больше мест')}>+</button>
            </div>
            <span className="booking-hint">{t('Свободно мест: {count}', { count: ad.seats })}</span>
          </div>

          <fieldset className="booking-payment-options">
            <legend>{t('Как договориться об оплате')}</legend>
            {[
              { value: 'agree', title: t('Договориться напрямую'), text: t('Обсудить с водителем удобный способ и срок оплаты.') },
              {
                value: 'half',
                title: t('Предложить предоплату 50%'),
                text: halfDeposit === null ? t('Попросите водителя подтвердить сумму.') : t('Ориентировочно {amount} сом из {price}.', { amount: halfDeposit, price: ad.price }),
              },
            ].map((option) => (
              <label key={option.value} className={paymentOption === option.value ? 'booking-payment-option selected' : 'booking-payment-option'}>
                <input type="radio" name="booking-payment" value={option.value} checked={paymentOption === option.value} onChange={() => setPaymentOption(option.value)} />
                <span><strong>{option.title}</strong><small>{option.text}</small></span>
              </label>
            ))}
          </fieldset>

          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="submit-button" disabled={busy}>
            {busy ? t('Отправляем запрос…') : t('Отправить запрос водителю')}
          </button>
          <p className="booking-note">{t('Сайт не принимает оплату. Бронь подтверждает водитель.')}</p>
        </form>
      )}
    </Modal>
  )
}

export default BookingModal
