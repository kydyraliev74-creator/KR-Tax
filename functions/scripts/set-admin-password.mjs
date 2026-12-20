// Создаёт (или обновляет) админ-аккаунт по номеру телефона и задаёт ему пароль
// для входа «номер + пароль» на сайте. Запускается вручную один раз, пароль нигде не сохраняется.
//
// Запуск (из папки functions):
//   set GOOGLE_APPLICATION_CREDENTIALS=путь\к\service-account.json   (PowerShell: $env:GOOGLE_APPLICATION_CREDENTIALS="...")
//   node scripts/set-admin-password.mjs +996773656576 ВАШ_ПАРОЛЬ
//
// Ключ сервисного аккаунта: Firebase Console → Project settings → Service accounts → Generate new private key.
// Храните этот файл в секрете и не добавляйте его в проект/репозиторий.

import { initializeApp, applicationDefault } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

const PROJECT_ID = 'kr-taxi-b87c5'
const PHONE_EMAIL_DOMAIN = 'phone.krtaxi.kg' // должен совпадать с src/App.jsx

const [phoneArg, password] = process.argv.slice(2)
const phone = `+${String(phoneArg || '').replace(/\D/g, '')}`

if (!/^\+996\d{9}$/.test(phone) || !password) {
  console.error('Использование: node scripts/set-admin-password.mjs +996XXXXXXXXX ПАРОЛЬ')
  process.exit(1)
}
if (password.length < 6) {
  console.error('Пароль должен быть не короче 6 символов.')
  process.exit(1)
}

initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID })
const auth = getAuth()
const db = getFirestore()
const email = `${phone.slice(1)}@${PHONE_EMAIL_DOMAIN}`

async function findUser() {
  try {
    return await auth.getUserByPhoneNumber(phone)
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error
  }
  try {
    return await auth.getUserByEmail(email)
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error
  }
  return null
}

let user = await findUser()
if (user) {
  user = await auth.updateUser(user.uid, { phoneNumber: phone, email, password })
  console.log(`Аккаунт найден (uid ${user.uid}), пароль обновлён.`)
} else {
  user = await auth.createUser({ phoneNumber: phone, email, password, displayName: 'Администратор' })
  console.log(`Создан новый аккаунт (uid ${user.uid}).`)
}

// Профиль в Firestore с ролью admin и 7-значным ID (как при обычной регистрации).
const userRef = db.doc(`users/${user.uid}`)
const counterRef = db.doc('counters/users')
const userNumber = await db.runTransaction(async (transaction) => {
  const profile = await transaction.get(userRef)
  if (profile.exists) {
    transaction.update(userRef, { role: 'admin' })
    return profile.data().userNumber
  }
  const counter = await transaction.get(counterRef)
  const next = (counter.exists ? Number(counter.data().last) || 1 : 1) + 1
  transaction.set(counterRef, { last: next })
  transaction.set(userRef, {
    uid: user.uid,
    name: user.displayName || 'Администратор',
    phone,
    email: '',
    authProvider: 'phone',
    role: 'admin',
    photo: '',
    userNumber: next,
    registeredAt: new Date().toISOString(),
    createdBy: 'set-admin-password script',
    createdAt: FieldValue.serverTimestamp(),
  })
  return next
})

console.log(`Готово: ${phone} — администратор, ID ${String(userNumber ?? '').padStart(7, '0')}.`)
console.log('Теперь войдите на сайте: «Аккаунт и данные» → номер и пароль → «Войти».')
process.exit(0)
