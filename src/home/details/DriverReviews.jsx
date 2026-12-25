import { useState } from 'react'
import { getLocale, t } from '../../shared/i18n/i18n.js'
import { formatRating } from '../../shared/ratings.js'
import { plural } from '../../shared/text.js'

const SHOWN = 4

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(getLocale(), { day: 'numeric', month: 'long', year: 'numeric' })
}

// Блок «Отзывы о водителе» на странице поездки: средняя оценка, полоски 5…1 и последние отзывы.
function DriverReviews({ rating }) {
  const [showAll, setShowAll] = useState(false)

  if (!rating?.count) {
    return (
      <section className="detail-panel driver-reviews">
        <h2>{t('Отзывы о водителе')}</h2>
        <p className="driver-reviews-empty">{t('У этого водителя пока нет отзывов. Отзыв можно оставить после подтверждённой поездки.')}</p>
      </section>
    )
  }

  const counts = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: rating.reviews.filter((review) => Number(review.rating) === stars).length,
  }))
  const list = showAll ? rating.reviews : rating.reviews.slice(0, SHOWN)

  return (
    <section className="detail-panel driver-reviews">
      <h2>{t('Отзывы о водителе')}</h2>
      <div className="driver-reviews-summary">
        <div className="driver-reviews-score">
          <strong>{formatRating(rating.average)}</strong>
          <span aria-hidden="true">{'★'.repeat(Math.round(rating.average))}{'☆'.repeat(5 - Math.round(rating.average))}</span>
          <small>{rating.count} {plural(rating.count, 'отзыв', 'отзыва', 'отзывов')}</small>
        </div>
        <ul className="driver-reviews-bars" aria-label={t('Распределение оценок')}>
          {counts.map((item) => (
            <li key={item.stars}>
              <span>{item.stars}★</span>
              <i><b style={{ width: `${(item.count / rating.count) * 100}%` }} /></i>
              <small>{item.count}</small>
            </li>
          ))}
        </ul>
      </div>

      <ul className="driver-reviews-list">
        {list.map((review) => (
          <li key={review.id}>
            <div>
              <strong>{review.clientName || t('Пассажир')}</strong>
              <span className="driver-review-stars" aria-label={t('Оценка {rating} из 5', { rating: review.rating })}>
                {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
              </span>
              <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
            </div>
            {review.comment ? <p>{review.comment}</p> : <p className="driver-review-silent">{t('Без комментария')}</p>}
          </li>
        ))}
      </ul>
      {rating.reviews.length > SHOWN && (
        <button type="button" className="ghost-button" onClick={() => setShowAll((value) => !value)}>
          {showAll ? t('Свернуть отзывы') : t('Показать все отзывы ({count})', { count: rating.reviews.length })}
        </button>
      )}
    </section>
  )
}

export default DriverReviews
