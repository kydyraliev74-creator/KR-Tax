import { EmailAuthProvider, linkWithCredential, updatePassword } from 'firebase/auth'
import { doc, runTransaction } from 'firebase/firestore'
import { db } from '../firebase.jsx'
import { phoneToEmail } from '../utils.js'
import { t } from './i18n/i18n.js'

const ADMIN_USER_NUMBER = 1
const MAX_USER_NUMBER = 9999999

// Берёт следующий свободный 7-значный ID из counters/users и записывает его пользователю.
// Если newAccount передан — создаёт профиль, иначе добавляет номер к существующему
// (аккаунты, созданные до появления ID).
export async function takeNextUserNumber(transaction, userRef, newAccount) {
  const counterRef = doc(db, 'counters', 'users')
  const counter = await transaction.get(counterRef)
  // 0000001 зарезервирован за администратором, обычные пользователи начинают с 0000002.
  const last = counter.exists() ? Number(counter.data().last) || ADMIN_USER_NUMBER : ADMIN_USER_NUMBER
  const next = last + 1
  if (next > MAX_USER_NUMBER) throw new Error(t('Достигнут лимит 7-значных ID пользователей.'))
  transaction.set(counterRef, { last: next })
  if (newAccount) transaction.set(userRef, { ...newAccount, userNumber: next })
  else transaction.update(userRef, { userNumber: next })
  return next
}

// Выдаёт ID профилю, у которого его ещё нет. При ошибке возвращает профиль как есть.
export async function ensureUserNumber(uid, profile) {
  if (Number.isInteger(profile.userNumber)) return profile
  try {
    const userRef = doc(db, 'users', uid)
    const userNumber = await runTransaction(db, async (transaction) => {
      const fresh = await transaction.get(userRef)
      if (Number.isInteger(fresh.data()?.userNumber)) return fresh.data().userNumber
      return takeNextUserNumber(transaction, userRef)
    })
    return { ...profile, userNumber }
  } catch (error) {
    console.error('Не удалось выдать ID пользователя:', error)
    return profile
  }
}

// Привязывает пароль к аккаунту, вошедшему по SMS (или меняет уже привязанный).
export async function setPhonePassword(user, phone, password) {
  if (user.providerData.some((provider) => provider.providerId === 'password')) {
    await updatePassword(user, password)
    return
  }
  try {
    await linkWithCredential(user, EmailAuthProvider.credential(phoneToEmail(phone), password))
  } catch (error) {
    if (error?.code === 'auth/email-already-in-use' || error?.code === 'auth/credential-already-in-use') {
      throw new Error(t('Этот номер уже зарегистрирован. Войдите по номеру и паролю.'), { cause: error })
    }
    throw error
  }
}
