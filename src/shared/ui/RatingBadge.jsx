import { t } from '../i18n/i18n.js'
import { plural } from '../text.js'
import { formatRating } from '../ratings.js'

// Рейтинг водителя: «★ 4.8 · 23 отзыва» или «Новый водитель», если отзывов ещё нет.
// rating — запись из summarizeReviews() или undefined. compact — без слова «отзывов».
function RatingBadge({ rating, compact = false }) {
  if (!rating?.count) {
    return <span className="rating-badge rating-badge-new">{t('Новый водитель')}</span>
  }
  const label = t('Рейтинг {rating} из 5, {count} {reviews}', {
    rating: formatRating(rating.average),
    count: rating.count,
    reviews: plural(rating.count, 'отзыв', 'отзыва', 'отзывов'),
  })
  return (
    <span className="rating-badge" title={label} aria-label={label}>
      <span className="rating-star" aria-hidden="true">★</span>
      <b>{formatRating(rating.average)}</b>
      <span className="rating-count">
        {compact ? `(${rating.count})` : `· ${rating.count} ${plural(rating.count, 'отзыв', 'отзыва', 'отзывов')}`}
      </span>
    </span>
  )
}

export default RatingBadge
