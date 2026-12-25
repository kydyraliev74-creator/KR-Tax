import { useState } from 'react'
import { t } from '../../shared/i18n/i18n.js'
import { placeName } from '../../shared/i18n/places.js'
import Modal from '../../shared/ui/Modal.jsx'
import { POPULAR_PLACES } from './popularPlaces.js'

const EMPTY = { from: '', to: '', date: '', time: '', seats: 1, price: '', comment: '' }

// Окно «Я ищу машину»: откуда, куда, когда, сколько мест, цена и комментарий.
// Телефон берётся из профиля — по нему водители и будут звонить.
function RequestFormModal({ today, phone, onSubmit, onClose }) {
  const [values, setValues] = useState({ ...EMPTY, date: today })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const set = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }))

  async function submit(event) {
    event.preventDefault()
    if (values.from.trim().toLowerCase() === values.to.trim().toLowerCase()) {
      setError(t('Пункты «Откуда» и «Куда» совпадают.'))
      return
    }
    if (values.date < today) {
      setError(t('Выберите сегодняшнюю или будущую дату.'))
      return
    }
    if (!phone) {
      setError(t('Добавьте номер телефона в профиль, чтобы водители могли связаться с вами.'))
      return
    }
    setBusy(true)
    setError('')
    try {
      await onSubmit(values)
      onClose()
    } catch (submitError) {
      setError(submitError.message)
      setBusy(false)
    }
  }

  return (
    <Modal id="ride-request" eyebrow={t('Объявление пассажира')} title={t('Я ищу машину')} onClose={onClose} closeDisabled={busy}>
      <form className="ad-form request-form" onSubmit={submit}>
        <datalist id="popular-places">
          {POPULAR_PLACES.map((place) => <option key={place} value={place}>{placeName(place)}</option>)}
        </datalist>
        <label>{t('Откуда')}
          <input required maxLength={80} list="popular-places" value={values.from} onChange={set('from')} placeholder={t('Например: Бишкек')} />
        </label>
        <label>{t('Куда')}
          <input required maxLength={80} list="popular-places" value={values.to} onChange={set('to')} placeholder={t('Например: Нарын')} />
        </label>
        <label>{t('Дата')}
          <input type="date" required min={today} value={values.date} onChange={set('date')} />
        </label>
        <label>{t('Время (необязательно)')}
          <input type="time" value={values.time} onChange={set('time')} />
        </label>
        <label>{t('Сколько мест нужно')}
          <input type="number" required min="1" max="8" value={values.seats} onChange={set('seats')} />
        </label>
        <label>{t('Готов заплатить (необязательно)')}
          <input maxLength={40} value={values.price} onChange={set('price')} placeholder={t('Например: 1000 сом')} />
        </label>
        <label className="ad-description-field">{t('Комментарий (необязательно)')}
          <textarea rows="3" maxLength={300} value={values.comment} onChange={set('comment')} placeholder={t('Багаж, дети, откуда забрать и т.п.')} />
        </label>
        <label>{t('Телефон')}<input value={phone || ''} readOnly /></label>
        <span className="photo-hint">{t('Номер из профиля. Водители позвонят или напишут вам в WhatsApp.')}</span>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="submit-button" disabled={busy}>
          {busy ? t('Публикуем…') : t('Опубликовать')}
        </button>
      </form>
    </Modal>
  )
}

export default RequestFormModal
