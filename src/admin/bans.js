// Блокировки пользователей. Поле users/{uid}.ban ставит администратор из админ-панели,
// а правила Firestore (функция isBanned) запрещают заблокированному любые действия на сайте.
// ban = { permanent: boolean, until: Timestamp | null, reason: string, by: uid, at: Timestamp }
import { Timestamp, serverTimestamp } from 'firebase/firestore'
import { getLocale, t } from '../shared/i18n/i18n.js'

const HOUR = 60 * 60 * 1000
export const BAN_OPTIONS = [
  { value: '1h', label: 'на 1 час', ms: HOUR },
  { value: '1d', label: 'на 1 день', ms: 24 * HOUR },
  { value: '7d', label: 'на 7 дней', ms: 7 * 24 * HOUR },
  { value: '30d', label: 'на 30 дней', ms: 30 * 24 * HOUR },
  { value: 'forever', label: 'навсегда', ms: null },
]

// Готовит значение поля ban для записи в users/{uid}.
export function buildBan(duration, reason, adminUid) {
  const option = BAN_OPTIONS.find((item) => item.value === duration)
  if (!option) throw new Error('Неизвестный срок блокировки.')
  return {
    permanent: option.ms === null,
    until: option.ms === null ? null : Timestamp.fromMillis(Date.now() + option.ms),
    reason: String(reason || '').trim().slice(0, 300),
    by: adminUid,
    at: serverTimestamp(),
  }
}

function toDate(value) {
  if (!value) return null
  if (typeof value.toDate === 'function') return value.toDate()
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

// Возвращает действующую блокировку или null, если её нет или срок уже истёк.
export function getActiveBan(profile) {
  const ban = profile?.ban
  if (!ban) return null
  if (ban.permanent) return { permanent: true, until: null, reason: ban.reason || '' }
  const until = toDate(ban.until)
  if (!until || until <= new Date()) return null
  return { permanent: false, until, reason: ban.reason || '' }
}

export function describeBan(ban) {
  const term = ban.permanent
    ? t('навсегда')
    : t('до {date}', { date: ban.until.toLocaleString(getLocale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) })
  return [
    t('Аккаунт заблокирован администратором {term}.', { term }),
    ban.reason ? t('Причина: {reason}', { reason: ban.reason }) : '',
  ].filter(Boolean).join(' ')
}
