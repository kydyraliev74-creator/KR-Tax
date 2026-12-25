// Рейтинг водителей по отзывам: { [driverUid]: { average, count, reviews } }.
// reviews отсортированы от новых к старым.
export function summarizeReviews(reviews) {
  const byDriver = {}
  reviews.forEach((review) => {
    const rating = Number(review.rating)
    if (!review.driverUid || !Number.isFinite(rating) || rating < 1 || rating > 5) return
    const entry = byDriver[review.driverUid] || (byDriver[review.driverUid] = { total: 0, count: 0, reviews: [] })
    entry.total += rating
    entry.count += 1
    entry.reviews.push(review)
  })
  return Object.fromEntries(Object.entries(byDriver).map(([driverUid, entry]) => [driverUid, {
    average: Math.round((entry.total / entry.count) * 10) / 10,
    count: entry.count,
    reviews: entry.reviews.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))),
  }]))
}

// Рейтинг для показа: «4.8» (одна цифра после точки, без «.0» у целых — «5»).
export function formatRating(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}
