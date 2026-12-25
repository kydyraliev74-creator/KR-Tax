import { addDoc, collection, doc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase.jsx'
import { getErrorMessage } from '../utils.js'
import { t } from './i18n/i18n.js'
import { TRIP_STATUS } from './tripStatus.js'

function rethrow(error) {
  throw new Error(error instanceof Error && !error.code ? error.message : getErrorMessage(error), { cause: error })
}

// Запрос пассажира на поездку ad: сохраняется в trips, водитель видит его в «Мои поездки».
// Для демо-объявлений ничего не пишем в базу — только показываем, как это работает.
export async function createTripRequest({ ad, client, clientUid, seats, passengerName }) {
  if (ad.demo) return
  const requested = Math.max(1, Math.min(Number(seats) || 1, Number(ad.seats) || 1))
  try {
    await addDoc(collection(db, 'trips'), {
      clientUid,
      clientPhone: client.phone || '',
      passengerName: passengerName || client.name || '',
      seats: requested,
      driverUid: ad.ownerUid || '',
      driverName: ad.driverName || t('Водитель KR Taxi'),
      driverPhone: ad.phone,
      adId: String(ad.id),
      from: ad.from,
      to: ad.to,
      date: ad.date,
      time: ad.time,
      price: ad.price,
      requestedAt: new Date().toISOString(),
      status: TRIP_STATUS.pending,
    })
  } catch (error) {
    rethrow(error)
  }
}

// Пассажир отменяет свой запрос, пока водитель на него не ответил.
export async function cancelTripRequest(trip) {
  try {
    await updateDoc(doc(db, 'trips', trip.id), { status: TRIP_STATUS.cancelled, statusUpdatedAt: new Date().toISOString() })
  } catch (error) {
    rethrow(error)
  }
}
