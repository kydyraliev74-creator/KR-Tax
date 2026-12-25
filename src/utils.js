import { t } from './shared/i18n/i18n.js'
// Фото хранятся прямо в документах Firestore как сжатые data-URL (бесплатный тариф Spark:
// Firebase Storage на нём недоступен). Документ Firestore не может быть больше 1 МБ,
// поэтому размеры подобраны так, чтобы объявление с 5 фото и фото водителя поместилось.
export const MAX_CAR_PHOTO_FILE_SIZE = 10 * 1024 * 1024
const PHOTO_PRESETS = {
  car: { maxLength: 150_000, dimensions: [1024, 860, 720, 560, 420] },
  profile: { maxLength: 60_000, dimensions: [480, 400, 320, 240] },
  news: { maxLength: 220_000, dimensions: [1280, 1024, 860, 720, 560] },
}

export function getAdPhotos(ad) {
  if (Array.isArray(ad.photos)) return ad.photos.filter((photo) => typeof photo === 'string')
  return ad.photo ? [ad.photo] : []
}

export function formatUserId(userNumber) {
  return Number.isInteger(userNumber) ? String(userNumber).padStart(7, '0') : '—'
}

// Превращает номер в любом виде в 9 цифр без кода страны:
// «773656576», «0773656576», «996773656576», «+996 773 656 576» → «773656576».
export function toLocalPhoneDigits(input) {
  let digits = String(input || '').replace(/\D/g, '')
  if (String(input || '').trim().startsWith('+996')) digits = digits.slice(3)
  while (digits.length > 9 && digits.startsWith('996')) digits = digits.slice(3)
  if (digits.length > 9 && digits.startsWith('0')) digits = digits.slice(1)
  return digits.slice(0, 9)
}

// Номер в формате +996XXXXXXXXX (для проверки и сохранения).
export function formatPhone(phone) {
  return `+996${toLocalPhoneDigits(phone)}`
}

export const PHONE_MASK = '+996 ___ ___ ___'

// «77365» → «+996 773 65_ ___»
export function formatPhoneMask(digits) {
  let index = 0
  return PHONE_MASK.replace(/_/g, () => digits[index++] ?? '_')
}

// Позиция курсора сразу после последней введённой цифры.
export function phoneMaskCaret(digits) {
  if (!digits.length) return PHONE_MASK.indexOf('_')
  let seen = 0
  for (let index = 0; index < PHONE_MASK.length; index += 1) {
    if (PHONE_MASK[index] === '_' && ++seen === digits.length) return index + 1
  }
  return PHONE_MASK.length
}

// Firebase не умеет входить по паре «телефон + пароль», поэтому пароль хранится
// в служебном email-аккаунте, привязанном к подтверждённому номеру: +996555123456 → 996555123456@phone.krtaxi.kg
export const PHONE_EMAIL_DOMAIN = 'phone.krtaxi.kg'

export function phoneToEmail(phone) {
  return `${phone.replace(/\D/g, '')}@${PHONE_EMAIL_DOMAIN}`
}

export function isPhoneEmail(email) {
  return String(email || '').endsWith(`@${PHONE_EMAIL_DOMAIN}`)
}

export function getLoginErrorMessage(error) {
  if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email', 'auth/invalid-login-credentials'].includes(error?.code)) {
    return t('Неверный email, номер или пароль.')
  }
  if (error?.code === 'auth/operation-not-allowed') {
    return t('Вход по паролю не включён в Firebase Console (Authentication → Sign-in method → Email/Password).')
  }
  return getErrorMessage(error)
}

export function getErrorMessage(error) {
  if (error?.code === 'auth/user-disabled') return t('Аккаунт отключён администратором.')
  if (error?.code === 'auth/email-already-in-use') return t('Этот номер уже зарегистрирован. Войдите по номеру и паролю.')
  if (error?.code === 'auth/weak-password') return t('Пароль слишком простой: нужно не меньше 6 символов.')
  if (error?.code === 'auth/invalid-phone-number') return t('Проверьте номер телефона.')
  if (error?.code === 'auth/too-many-requests') return t('Слишком много попыток. Попробуйте позже.')
  if (error?.code === 'auth/invalid-verification-code') return t('Неверный код подтверждения.')
  if (error?.code === 'auth/code-expired') return t('Срок действия кода истёк. Запросите новый код.')
  if (error?.code === 'auth/popup-closed-by-user' || error?.code === 'auth/cancelled-popup-request') return t('Окно входа через Google было закрыто.')
  if (error?.code === 'auth/popup-blocked') return t('Браузер заблокировал окно Google. Разрешите всплывающие окна и попробуйте снова.')
  if (error?.code === 'auth/operation-not-allowed') return t('Этот способ входа не включён в Firebase Console (Authentication → Sign-in method).')
  if (error?.code === 'auth/account-exists-with-different-credential') return t('Аккаунт с этим email уже существует с другим способом входа.')
  if (error?.code === 'permission-denied' || error?.code === 'storage/unauthorized') {
    return t('Firebase отклонил операцию. Проверьте правила Firestore и Storage из файлов проекта.')
  }
  if (/exceeds the maximum allowed size|maximum.*size/i.test(error?.message || '')) {
    return t('Слишком много данных в одной записи (фото). Удалите одно-два фото и попробуйте снова.')
  }
  return error instanceof Error ? error.message : t('Не удалось выполнить операцию.')
}

export const compressCarPhoto = (file) => compressPhoto(file, 'car')
export const compressProfilePhoto = (file) => compressPhoto(file, 'profile')
export const compressNewsPhoto = (file) => compressPhoto(file, 'news')

async function compressPhoto(file, kind) {
  const { maxLength, dimensions } = PHOTO_PRESETS[kind]
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    throw new Error(t('Выберите фото в формате JPG, PNG или WebP.'))
  }
  if (file.size > MAX_CAR_PHOTO_FILE_SIZE) {
    throw new Error(t('Размер фотографии не должен превышать 10 МБ.'))
  }
  if (typeof createImageBitmap !== 'function') {
    throw new Error(t('Этот браузер не поддерживает обработку фотографий.'))
  }

  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error(t('Браузер не смог обработать фотографию.'))

    for (const maxDimension of dimensions) {
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.round(bitmap.width * scale)
      canvas.height = Math.round(bitmap.height * scale)
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

      for (const quality of [0.78, 0.62, 0.48]) {
        const compressedPhoto = canvas.toDataURL('image/jpeg', quality)
        if (compressedPhoto.length <= maxLength) return compressedPhoto
      }
    }

    throw new Error(t('Фото слишком большое. Выберите более компактный файл.'))
  } finally {
    bitmap.close()
  }
}
