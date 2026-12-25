// Статусы запроса на бронирование (поле trips/{id}.status).
// Те же строки проверяются в firestore.rules — меняете здесь, меняйте и там.
export const TRIP_STATUS = {
  pending: 'Запрос отправлен',
  confirmed: 'Подтверждена',
  declined: 'Отклонена',
  completed: 'Завершена',
  cancelled: 'Отменена',
}

export const TRIP_STATUS_LIST = Object.values(TRIP_STATUS)

// Цвет бейджа статуса на сайте и в админ-панели.
export const TRIP_STATUS_TONE = {
  [TRIP_STATUS.pending]: 'yellow',
  [TRIP_STATUS.confirmed]: 'green',
  [TRIP_STATUS.declined]: 'red',
  [TRIP_STATUS.completed]: 'blue',
  [TRIP_STATUS.cancelled]: 'muted',
}

// Запрос, который ещё «живой»: повторно бронировать эту же поездку не нужно.
export function isActiveTrip(trip) {
  const status = trip?.status || TRIP_STATUS.pending
  return status === TRIP_STATUS.pending || status === TRIP_STATUS.confirmed
}

// О поездке можно оставить отзыв, только если водитель её подтвердил (и дата уже прошла).
export function canReviewTrip(trip, today) {
  return trip.date < today && (trip.status === TRIP_STATUS.confirmed || trip.status === TRIP_STATUS.completed)
}
