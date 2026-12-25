import { useState } from 'react'
import { addDoc, collection, deleteDoc, deleteField, doc, getDoc, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from '../../firebase.jsx'
import { getErrorMessage } from '../../utils.js'
import { BAN_OPTIONS, buildBan } from '../bans.js'
import { ROLE_LABELS } from './adminUtils.js'

// Все действия администратора с подтверждением и записью в Firestore.
// busyId — что сейчас сохраняется (кнопка блокируется), actionError — текст последней ошибки.
export function useAdminActions({ ads, today, currentUser, onViewAs }) {
  const [busyId, setBusyId] = useState('')
  const [actionError, setActionError] = useState('')

  async function runAction(id, action) {
    setBusyId(id)
    setActionError('')
    try {
      await action()
    } catch (error) {
      setActionError(getErrorMessage(error))
    } finally {
      setBusyId('')
    }
  }

  function logEntry(action, targetUid, details = {}) {
    return { adminUid: currentUser.id, action, targetUid, ...details, at: serverTimestamp() }
  }

  const deleteAdDocs = (list) => Promise.all(list.map((ad) => deleteDoc(doc(db, 'ads', String(ad.id)))))

  function deleteAd(ad) {
    if (!window.confirm(`Удалить объявление «${ad.from} → ${ad.to}» (${ad.car})?`)) return
    runAction(ad.id, () => deleteAdDocs([ad]))
  }

  function deletePastAds() {
    const pastAds = ads.filter((ad) => ad.date < today)
    if (!pastAds.length) return
    if (!window.confirm(`Удалить все прошедшие объявления (${pastAds.length})? Это действие нельзя отменить.`)) return
    runAction('past-ads', () => deleteAdDocs(pastAds))
  }

  function deleteUserAds(user, userAds) {
    if (!window.confirm(`Удалить все объявления ${user.name} (${userAds.length})? Это действие нельзя отменить.`)) return
    runAction(user.id, () => deleteAdDocs(userAds))
  }

  function changeRole(user, role) {
    if (user.id === currentUser.id) return
    const warning = role === 'admin'
      ? `Назначить ${user.name} администратором? Он получит полный доступ к панели.`
      : `Изменить роль ${user.name} на «${ROLE_LABELS[role]}»?`
    if (!window.confirm(warning)) return
    runAction(user.id, () => updateDoc(doc(db, 'users', user.id), { role }))
  }

  function deleteUser(user) {
    if (user.id === currentUser.id) return
    if (!window.confirm(`Удалить профиль ${user.name}? Аккаунт входа останется в Firebase Authentication, при следующем входе пользователь заполнит профиль заново.`)) return
    runAction(user.id, async () => {
      await deleteDoc(doc(db, 'users', user.id))
      // Освобождаем номер для входа (если пользователь регистрировался с email).
      const digits = String(user.phone || '').replace(/\D/g, '')
      if (!digits) return
      const phoneLogin = await getDoc(doc(db, 'phoneLogins', digits)).catch(() => null)
      if (phoneLogin?.data()?.uid === user.id) await deleteDoc(phoneLogin.ref)
    })
  }

  function banUser(user, duration) {
    const option = BAN_OPTIONS.find((item) => item.value === duration)
    if (!option) return
    const reason = window.prompt(`Заблокировать ${user.name} ${option.label}?\nПричина (увидит пользователь, можно оставить пустой):`, '')
    if (reason === null) return
    runAction(user.id, () => {
      // Блокировка и запись в журнал сохраняются вместе (обе или ни одной).
      const batch = writeBatch(db)
      batch.update(doc(db, 'users', user.id), { ban: buildBan(duration, reason, currentUser.id) })
      batch.set(doc(collection(db, 'adminLog')), logEntry('ban', user.id, { duration, reason: reason.trim().slice(0, 300) }))
      return batch.commit()
    })
  }

  function unbanUser(user) {
    if (!window.confirm(`Разблокировать ${user.name}?`)) return
    runAction(user.id, () => {
      const batch = writeBatch(db)
      batch.update(doc(db, 'users', user.id), { ban: deleteField() })
      batch.set(doc(collection(db, 'adminLog')), logEntry('unban', user.id))
      return batch.commit()
    })
  }

  // «Открыть как пользователь»: сайт показывается так, как его видит пользователь,
  // и админ может править его объявления и профиль. Пароль пользователя не нужен.
  function viewAs(user) {
    if (!window.confirm(`Открыть сайт от имени ${user.name}?\nВы увидите его объявления, поездки и профиль и сможете их изменить. Действие записывается в журнал.`)) return
    runAction(user.id, async () => {
      await addDoc(collection(db, 'adminLog'), logEntry('view_as', user.id))
      onViewAs(user)
    })
  }

  function changeTripStatus(trip, status) {
    runAction(trip.id, () => updateDoc(doc(db, 'trips', trip.id), { status, statusUpdatedAt: new Date().toISOString() }))
  }

  function deleteTrip(trip) {
    if (!window.confirm(`Удалить запрос на поездку «${trip.from} → ${trip.to}»?`)) return
    runAction(trip.id, () => deleteDoc(doc(db, 'trips', trip.id)))
  }

  function deleteReview(review, clientName) {
    if (!window.confirm(`Удалить отзыв ${clientName}? Это действие нельзя отменить.`)) return
    runAction(review.id, () => deleteDoc(doc(db, 'reviews', review.id)))
  }

  // Новости и реквизиты сами показывают ошибки в своих формах, поэтому здесь они только бросают Error.
  async function saveNewsItem(newsItem, id) {
    try {
      const timestamp = new Date().toISOString()
      const newsRef = id ? doc(db, 'news', id) : doc(collection(db, 'news'))
      // Фото новости уже сжато и хранится прямо в документе (без Firebase Storage).
      const savedNews = { ...newsItem, image: newsItem.image || '', imageStoragePath: '' }
      if (id) await updateDoc(newsRef, { ...savedNews, updatedAt: timestamp })
      else await setDoc(newsRef, { ...savedNews, createdAt: timestamp, updatedAt: timestamp })
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error })
    }
  }

  async function deleteNewsItem(id) {
    try {
      await deleteDoc(doc(db, 'news', id))
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error })
    }
  }

  async function saveSupportDetails(text) {
    try {
      await setDoc(doc(db, 'settings', 'public'), { supportDetails: text.trim() }, { merge: true })
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error })
    }
  }

  return {
    busyId,
    actionError,
    deleteAd,
    deletePastAds,
    deleteUserAds,
    changeRole,
    deleteUser,
    banUser,
    unbanUser,
    viewAs,
    changeTripStatus,
    deleteTrip,
    deleteReview,
    saveNewsItem,
    deleteNewsItem,
    saveSupportDetails,
  }
}
