import { useMemo } from 'react'
import { formatDateTime } from '../adminUtils.js'
import { Card, EmptyRow, Row } from '../ui.jsx'
import styles from '../admin.module.scss'

// Раздел «Отзывы»: звёзды, клиент, поездка, комментарий и удаление.
function ReviewsSection({ reviews, avgRating, tripsById, usersById, actions }) {
  const sortedReviews = useMemo(
    () => [...reviews].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))),
    [reviews],
  )

  return (
    <Card title="Отзывы клиентов" count={reviews.length} actions={<span className={styles.ratingBig}>★ {avgRating}</span>}>
      {sortedReviews.length ? sortedReviews.map((review) => {
        const trip = tripsById.get(review.tripId)
        const client = usersById.get(review.clientUid)
        const rating = Math.max(0, Math.min(5, Number(review.rating) || 0))
        return (
          <Row
            key={review.id}
            title={(
              <>
                <span className={styles.stars} aria-label={`Оценка ${rating} из 5`}>{'★'.repeat(rating)}{'☆'.repeat(5 - rating)}</span>
                {client?.name || 'Клиент'}
              </>
            )}
            actions={(
              <button type="button" className={styles.dangerButton} disabled={actions.busyId === review.id} onClick={() => actions.deleteReview(review, client?.name || 'клиента')}>
                Удалить
              </button>
            )}
          >
            <small>{trip ? `${trip.from} → ${trip.to} · ${trip.date} · водитель ${trip.driverName}` : 'Поездка удалена'} · {formatDateTime(review.createdAt)}</small>
            {review.comment && <p className={styles.reviewText}>{review.comment}</p>}
          </Row>
        )
      }) : <EmptyRow>Отзывов пока нет.</EmptyRow>}
    </Card>
  )
}

export default ReviewsSection
