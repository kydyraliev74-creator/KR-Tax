import { useEffect, useEffectEvent } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase.jsx'
import { getActiveBan } from '../admin/bans.js'

// Следит за своим профилем: если администратор заблокировал аккаунт — вызывает onBanned(ban).
export function useBanWatch(uid, onBanned) {
  const handleBan = useEffectEvent(onBanned)

  useEffect(() => {
    if (!uid) return undefined
    return onSnapshot(doc(db, 'users', uid), (snapshot) => {
      const ban = getActiveBan(snapshot.data())
      if (ban) handleBan(ban)
    }, () => {})
  }, [uid])
}
