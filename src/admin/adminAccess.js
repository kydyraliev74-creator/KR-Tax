import { doc, runTransaction } from 'firebase/firestore'
import { db } from '../firebase.jsx'
import { isPhoneEmail, phoneToEmail } from '../utils.js'

// Аккаунты, которые при входе или регистрации сразу получают роль администратора.
// ВАЖНО: тот же список должен быть в firestore.rules (функция isAdminAccount),
// иначе Firebase не разрешит сохранить роль admin.
export const ADMIN_EMAILS = ['danielkydyraliev10@gmail.com']
export const ADMIN_PHONES = ['+996773656576']

// Админ-панель не показывается в меню: она открывается только по адресу сайта /admin
// и только после ввода пароля администратора (см. AdminGate.jsx).
export const ADMIN_PATH = '/admin'

export function isAdminAccount(firebaseUser) {
  if (!firebaseUser) return false
  const email = String(firebaseUser.email || '').toLowerCase()
  if (email && firebaseUser.emailVerified && ADMIN_EMAILS.includes(email)) return true
  // Вход «номер + пароль» без SMS: аккаунт администратора — служебный email его номера.
  if (ADMIN_PHONES.some((phone) => phoneToEmail(phone) === email)) return true
  return Boolean(firebaseUser.phoneNumber && ADMIN_PHONES.includes(firebaseUser.phoneNumber))
}

// Номер телефона аккаунта: подтверждённый по SMS или из служебного email «номер@phone.krtaxi.kg».
export function getAccountPhone(firebaseUser) {
  if (firebaseUser?.phoneNumber) return firebaseUser.phoneNumber
  return isPhoneEmail(firebaseUser?.email) ? `+${firebaseUser.email.split('@')[0]}` : ''
}

// Создаёт профиль администратора или повышает существующий профиль до admin.
// Выполняется в транзакции, поэтому повторный вызов не создаст второй профиль.
// 0000001 зарезервирован за профилем администратора.
export async function ensureAdminProfile(firebaseUser) {
  const userRef = doc(db, 'users', firebaseUser.uid)
  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(userRef)
    if (snapshot.exists()) {
      const profile = snapshot.data()
      if (profile.role !== 'admin' || profile.userNumber !== 1) {
        transaction.update(userRef, { role: 'admin', userNumber: 1 })
      }
      return { ...profile, role: 'admin', userNumber: 1, id: firebaseUser.uid }
    }

    const account = {
      uid: firebaseUser.uid,
      name: firebaseUser.displayName || 'Администратор',
      phone: getAccountPhone(firebaseUser),
      email: isPhoneEmail(firebaseUser.email) ? '' : firebaseUser.email || '',
      authProvider: getAccountPhone(firebaseUser) ? 'phone' : 'google',
      role: 'admin',
      photo: firebaseUser.photoURL || '',
      registeredAt: new Date().toISOString(),
    }
    transaction.set(userRef, { ...account, userNumber: 1 })
    return { ...account, userNumber: 1, id: firebaseUser.uid }
  })
}

export async function ensureAdminProfileFromMarker(firebaseUser) {
  const userRef = doc(db, 'users', firebaseUser.uid)
  return runTransaction(db, async (transaction) => {
    const marker = await transaction.get(doc(db, 'admin', firebaseUser.uid))
    if (!marker.exists() || marker.data()?.role !== 'admin') return null

    const snapshot = await transaction.get(userRef)
    if (snapshot.exists()) {
      const profile = snapshot.data()
      if (profile.role !== 'admin' || profile.userNumber !== 1) {
        transaction.update(userRef, { role: 'admin', userNumber: 1 })
      }
      return { ...profile, role: 'admin', userNumber: 1, id: firebaseUser.uid }
    }

    const account = {
      uid: firebaseUser.uid,
      name: marker.data()?.name || firebaseUser.displayName || 'Администратор',
      phone: getAccountPhone(firebaseUser),
      email: isPhoneEmail(firebaseUser.email) ? '' : firebaseUser.email || '',
      authProvider: firebaseUser.providerData?.[0]?.providerId === 'password' ? 'password' : 'google',
      role: 'admin',
      photo: firebaseUser.photoURL || '',
      registeredAt: new Date().toISOString(),
    }
    transaction.set(userRef, { ...account, userNumber: 1 })
    return { ...account, userNumber: 1, id: firebaseUser.uid }
  })
}
