import { useEffect, useState } from 'react'
import { collection, doc, onSnapshot, query, runTransaction, updateDoc, where } from 'firebase/firestore'
import { db } from '../firebase.jsx'
import { t } from '../shared/i18n/i18n.js'
import { TRIP_STATUS } from '../shared/tripStatus.js'
import { getErrorMessage } from '../utils.js'

// Запросы пассажиров на поездки водителя driverUid (в реальном времени) и ответы на них.
// Подтверждение в одной транзакции меняет статус запроса и уменьшает свободные места в объявлении,
// поэтому места не уйдут «в минус», даже если водитель подтвердит два запроса одновременно.
export function useDriverRequests(driverUid, onError) {
  const [state, setState] = useState({ uid: null, items: [] })
  const [busyId, setBusyId] = useState('')

  useEffect(() => {
    if (!driverUid) return undefined
    return onSnapshot(
      query(collection(db, 'trips'), where('driverUid', '==', driverUid)),
      (snapshot) => setState({
        uid: driverUid,
        items: snapshot.docs
          .map((item) => ({ ...item.data(), id: item.id }))
          .sort((a, b) => String(b.requestedAt || '').localeCompare(String(a.requestedAt || ''))),
      }),
      (error) => onError(getErrorMessage(error)),
    )
  }, [driverUid, onError])

  async function run(trip, task) {
    setBusyId(trip.id)
    try {
      await task()
      onError('')
    } catch (error) {
      onError(error instanceof Error && !error.code ? error.message : getErrorMessage(error))
    } finally {
      setBusyId('')
    }
  }

  function confirm(trip) {
    return run(trip, () => runTransaction(db, async (transaction) => {
      const tripRef = doc(db, 'trips', trip.id)
      const adRef = doc(db, 'ads', String(trip.adId))
      const [tripSnap, adSnap] = await Promise.all([transaction.get(tripRef), transaction.get(adRef)])
      if (!tripSnap.exists() || tripSnap.data().status !== TRIP_STATUS.pending) {
        throw new Error(t('Этот запрос уже обработан.'))
      }
      const requested = Number(tripSnap.data().seats) || 1
      const updatedAt = new Date().toISOString()
      if (adSnap.exists()) {
        const free = Number(adSnap.data().seats) || 0
        if (free < requested) throw new Error(t('Не хватает свободных мест: осталось {count}.', { count: free }))
        transaction.update(adRef, { seats: free - requested })
      }
      transaction.update(tripRef, { status: TRIP_STATUS.confirmed, statusUpdatedAt: updatedAt })
    }))
  }

  function setStatus(trip, status) {
    return run(trip, () => updateDoc(doc(db, 'trips', trip.id), { status, statusUpdatedAt: new Date().toISOString() }))
  }

  return {
    requests: driverUid && state.uid === driverUid ? state.items : [],
    busyId,
    confirm,
    decline: (trip) => setStatus(trip, TRIP_STATUS.declined),
    complete: (trip) => setStatus(trip, TRIP_STATUS.completed),
  }
}
