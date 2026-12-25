import { useEffect, useState } from 'react'
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '../../firebase.jsx'
import { getErrorMessage } from '../../utils.js'
import { LOG_LIMIT } from './adminUtils.js'

// Живые данные для админ-панели: пользователи, запросы на поездки, отзывы и журнал.
// Объявления и новости приходят из App (они уже загружены для сайта).
export function useAdminData() {
  const [users, setUsers] = useState([])
  const [trips, setTrips] = useState([])
  const [reviews, setReviews] = useState([])
  const [adminLog, setAdminLog] = useState([])
  const [loadError, setLoadError] = useState('')
  const [logError, setLogError] = useState('')

  useEffect(() => {
    const onError = (error) => setLoadError(getErrorMessage(error))
    const subscribe = (source, setter, handleError = onError) => onSnapshot(
      typeof source === 'string' ? collection(db, source) : source,
      (snapshot) => setter(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))),
      handleError,
    )
    const unsubscribers = [
      subscribe('users', setUsers),
      subscribe('trips', setTrips),
      subscribe('reviews', setReviews),
      // Ошибка журнала не должна мешать остальной панели (например, правила ещё не задеплоены).
      subscribe(query(collection(db, 'adminLog'), orderBy('at', 'desc'), limit(LOG_LIMIT)), setAdminLog, (error) => setLogError(getErrorMessage(error))),
    ]
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe())
  }, [])

  return { users, trips, reviews, adminLog, loadError, logError }
}
