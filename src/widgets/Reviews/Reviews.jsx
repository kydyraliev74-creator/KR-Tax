import { useState } from 'react'
import { t } from '../../shared/i18n/i18n.js'
import { placeName } from '../../shared/i18n/places.js'
import { canReviewTrip } from '../../shared/tripStatus.js'

function ReviewForm({ trip, onSave }) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  if (submitted) return <p className="review-comment" role="status">{t('Спасибо, отзыв сохранён.')}</p>

  async function submitReview(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const rating = Number(form.get('rating'))
    const comment = String(form.get('comment') || '').trim()
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setError(t('Выберите оценку от 1 до 5.'))
      return
    }

    setSaving(true)
    setError('')
    try {
      await onSave(trip, { rating, comment })
      setSubmitted(true)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t('Не удалось сохранить отзыв.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="review-form" onSubmit={submitReview}>
      <label>{t('Оценка поездки')}
        <select name="rating" defaultValue="" required>
          <option value="" disabled>{t('Выберите оценку')}</option>
          {[5, 4, 3, 2, 1].map((rating) => (
            <option value={rating} key={rating}>{t('{rating} из 5', { rating })}</option>
          ))}
        </select>
      </label>
      <label>{t('Комментарий (необязательно)')}
        <textarea name="comment" rows="3" maxLength="600" placeholder={t('Поделитесь впечатлением о поездке')} />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="submit-button" disabled={saving}>
        {saving ? t('Сохраняем…') : t('Оставить отзыв')}
      </button>
    </form>
  )
}

function ReviewsPage({ user, trips, reviews, today, onSave }) {
  const completedTrips = trips
    // Отзыв — только о поездке, которую водитель подтвердил и дата которой прошла.
    .filter((trip) => trip.clientUid === user.uid && canReviewTrip(trip, today))
    .sort((first, second) => String(second.date).localeCompare(String(first.date)))
  const reviewsByTrip = new Map(reviews.map((review) => [review.tripId, review]))

  return (
    <section className="reviews-page">
      {user.role !== 'client' ? (
        <div className="empty-state">
          <h3>{t('Отзывы доступны клиентам')}</h3>
          <p>{t('Оставить отзыв можно после завершённой поездки.')}</p>
        </div>
      ) : completedTrips.length ? (
        <div className="reviews-list">
          {completedTrips.map((trip) => {
            const review = reviewsByTrip.get(trip.id)
            return (
              <article className="review-card" key={trip.id}>
                <div className="review-card-heading">
                  <div>
                    <strong>{placeName(trip.from)} → {placeName(trip.to)}</strong>
                    <span>{trip.date} · {t('Водитель')}: {trip.driverName || 'KR Taxi'}</span>
                  </div>
                  {review && <span className="review-rating">{review.rating} / 5</span>}
                </div>
                {review ? (
                  review.comment
                    ? <p className="review-comment">{review.comment}</p>
                    : <p className="review-comment">{t('Отзыв сохранён без комментария.')}</p>
                ) : (
                  <ReviewForm trip={trip} onSave={onSave} />
                )}
              </article>
            )
          })}
        </div>
      ) : (
        <div className="empty-state">
          <h3>{t('Пока нет завершённых поездок')}</h3>
          <p>{t('После поездки здесь можно будет оценить водителя и оставить комментарий.')}</p>
        </div>
      )}
    </section>
  )
}

export default ReviewsPage
