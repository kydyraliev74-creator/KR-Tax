import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from '../firebase.jsx'
import { formatPhone, phoneToEmail } from '../utils.js'
import { t } from './i18n/i18n.js'

// Вход «email или номер + пароль».
// Пользователь, который при регистрации указал email, входит в Firebase по этому email.
// Чтобы он мог войти и по номеру, храним связку phoneLogins/{996XXXXXXXXX} → { email, uid }.
// Без email аккаунт создаётся на служебном адресе номера (996…@phone.krtaxi.kg), как раньше.

const PHONE_PATTERN = /^\+996\d{9}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(value) {
  return EMAIL_PATTERN.test(String(value || '').trim())
}

function phoneLoginRef(phone) {
  return doc(db, 'phoneLogins', phone.replace(/\D/g, ''))
}

// Email, привязанный к номеру при регистрации, или '' (нет связки / правила ещё не опубликованы).
async function findEmailByPhone(phone) {
  try {
    const snapshot = await getDoc(phoneLoginRef(phone))
    return snapshot.exists() ? String(snapshot.data().email || '') : ''
  } catch {
    return ''
  }
}

// Превращает то, что ввели в поле «Email или номер телефона», в email для входа в Firebase.
// Ошибка — если ввели не email и не номер Кыргызстана.
export async function resolveLoginEmail(login) {
  const value = String(login || '').trim()
  if (value.includes('@')) {
    if (!isValidEmail(value)) throw new Error(t('Проверьте email: например, name@gmail.com.'))
    return value.toLowerCase()
  }
  const phone = formatPhone(value)
  if (!PHONE_PATTERN.test(phone)) {
    throw new Error(t('Введите email или номер Кыргызстана: 0555 123 456 или +996 555 123 456.'))
  }
  return (await findEmailByPhone(phone)) || phoneToEmail(phone)
}

// true, если номер уже привязан к аккаунту с email.
export async function isPhoneLinkedToEmail(phone) {
  return Boolean(await findEmailByPhone(phone))
}

// Сохраняет связку «номер → email» после регистрации с email.
// Не прерывает регистрацию, если запись не удалась (например, правила Firestore не опубликованы).
export async function savePhoneLogin(phone, email, uid) {
  try {
    await setDoc(phoneLoginRef(phone), { email: email.toLowerCase(), uid })
    return true
  } catch (error) {
    console.error('Не удалось сохранить вход по номеру:', error)
    return false
  }
}
