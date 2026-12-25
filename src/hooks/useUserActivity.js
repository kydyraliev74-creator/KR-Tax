import { useEffect, useState } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase.jsx'
import { getErrorMessage } from '../utils.js'

// Поездки и отзывы пользователя uid (свой аккаунт или открытый админом).
// Без uid (гость) возвращает пустые списки.
export function useUserActivity(uid, onError) {
  const [trips, setTrips] = useState({ uid: null, items: [] })
  const [reviews, setReviews] = useState({ uid: null, items: [] })

  useEffect(() => {
    if (!uid) return undefined
    const toItems = (snapshot) => snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))
    const handleError = (error) => onError(getErrorMessage(error))
    const unsubscribeTrips = onSnapshot(
      query(collection(db, 'trips'), where('clientUid', '==', uid)),
      (snapshot) => setTrips({ uid, items: toItems(snapshot) }),
      handleError,
    )
    const unsubscribeReviews = onSnapshot(
      query(collection(db, 'reviews'), where('clientUid', '==', uid)),
      (snapshot) => setReviews({ uid, items: toItems(snapshot) }),
      handleError,
    )
    return () => {
      unsubscribeTrips()
      unsubscribeReviews()
    }
  }, [uid, onError])

  // Данные другого пользователя (до прихода новой подписки) не показываем.
  return {
    trips: uid && trips.uid === uid ? trips.items : [],
    reviews: uid && reviews.uid === uid ? reviews.items : [],
  }
}
