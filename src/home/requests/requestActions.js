import { addDoc, collection, deleteDoc, doc } from 'firebase/firestore'
import { db } from '../../firebase.jsx'
import { getErrorMessage } from '../../utils.js'

// Объявление пассажира «Ищу машину». Поля и лимиты совпадают с проверкой в firestore.rules (rideRequests).
export async function createRideRequest({ user, uid, values }) {
  try {
    await addDoc(collection(db, 'rideRequests'), {
      from: values.from.trim().slice(0, 80),
      to: values.to.trim().slice(0, 80),
      date: values.date,
      time: values.time || '',
      seats: Math.max(1, Math.min(8, Number(values.seats) || 1)),
      price: values.price.trim().slice(0, 40),
      comment: values.comment.trim().slice(0, 300),
      phone: String(user.phone || '').slice(0, 20),
      ownerUid: uid,
      ownerName: String(user.name || '').trim().split(/\s+/)[0].slice(0, 80),
      createdAt: new Date().toISOString(),
    })
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

export async function deleteRideRequest(request) {
  try {
    await deleteDoc(doc(db, 'rideRequests', request.id))
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}
