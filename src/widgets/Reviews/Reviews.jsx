import { useState } from 'react'

function ReviewForm({ trip, onSave }) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  if (submitted) return <p className="review-comment" role="status">Спасибо, отзыв сохранён.</p>

  async function submitReview(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const rating = Number(form.get('rating'))
    const comment = String(form.get('comment') || '').trim()
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setError('Выберите оценку от 1 до 5.')
      return
    }

    setSaving(true)
    setError('')
    try {
      await onSave(trip, { rating, comment })
      setSubmitted(true)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Не удалось сохранить отзыв.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="review-form" onSubmit={submitReview}>
      <label>Оценка поездки
        <select name="rating" defaultValue="" required>
          <option value="" disabled>Выберите оценку</option>
          {[5, 4, 3, 2, 1].map((rating) => (
            <option value={rating} key={rating}>{rating} из 5</option>
          ))}
        </select>
      </label>
      <label>Комментарий (необязательно)
        <textarea name="comment" rows="3" maxLength="600" placeholder="Поделитесь впечатлением о поездке" />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="submit-button" disabled={saving}>
        {saving ? 'Сохраняем…' : 'Оставить отзыв'}
      </button>
    </form>
  )
}

function ReviewsPage({ user, trips, reviews, today, onSave }) {
  const completedTrips = trips
    .filter((trip) => trip.clientUid === user.uid && trip.date < today)
    .sort((first, second) => String(second.date).localeCompare(String(first.date)))
  const reviewsByTrip = new Map(reviews.map((review) => [review.tripId, review]))

  return (
    <section className="reviews-page">
      <p className="eyebrow">История поездок</p>
      <h1>Ваши оставленные отзывы</h1>
      {user.role !== 'client' ? (
        <div className="empty-state">
          <h3>Отзывы доступны клиентам</h3>
          <p>Оставить отзыв можно после завершённой поездки.</p>
        </div>
      ) : completedTrips.length ? (
        <div className="reviews-list">
          {completedTrips.map((trip) => {
            const review = reviewsByTrip.get(trip.id)
            return (
              <article className="review-card" key={trip.id}>
                <div className="review-card-heading">
                  <div>
                    <strong>{trip.from} → {trip.to}</strong>
                    <span>{trip.date} · Водитель: {trip.driverName || 'KR Taxi'}</span>
                  </div>
                  {review && <span className="review-rating">{review.rating} / 5</span>}
                </div>
                {review ? (
                  review.comment
                    ? <p className="review-comment">{review.comment}</p>
                    : <p className="review-comment">Отзыв сохранён без комментария.</p>
                ) : (
                  <ReviewForm trip={trip} onSave={onSave} />
                )}
              </article>
            )
          })}
        </div>
      ) : (
        <div className="empty-state">
          <h3>Пока нет завершённых поездок</h3>
          <p>После поездки здесь можно будет оценить водителя и оставить комментарий.</p>
        </div>
      )}
    </section>
  )
}

export default ReviewsPage
