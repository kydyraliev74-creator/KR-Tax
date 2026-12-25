// Общие константы и помощники админ-панели.

// Разделы бокового меню. group — подзаголовок в меню, description — подпись под заголовком страницы.
export const SECTIONS = [
  { id: 'overview', label: 'Обзор', icon: 'dashboard', group: 'Управление', description: 'Поездки, пользователи и активность сайта в реальном времени.' },
  { id: 'ads', label: 'Объявления', icon: 'car', group: 'Управление', description: 'Модерация поездок водителей: просмотр, поиск и удаление.' },
  { id: 'users', label: 'Пользователи', icon: 'users', group: 'Управление', description: 'Аккаунты клиентов и водителей: роли, блокировки, вход от имени.' },
  { id: 'trips', label: 'Поездки', icon: 'route', group: 'Управление', description: 'Запросы на бронирование и их статусы.' },
  { id: 'requests', label: 'Ищут машину', icon: 'users', group: 'Управление', description: 'Объявления пассажиров, которые ищут поездку.' },
  { id: 'reviews', label: 'Отзывы', icon: 'star', group: 'Управление', description: 'Оценки и комментарии клиентов после поездок.' },
  { id: 'news', label: 'Новости', icon: 'news', group: 'Сайт', description: 'Новости на главной странице сайта.' },
  { id: 'log', label: 'Журнал', icon: 'shield', group: 'Сайт', description: 'Действия администраторов: блокировки и просмотры аккаунтов.' },
  { id: 'settings', label: 'Настройки', icon: 'settings', group: 'Сайт', description: 'Реквизиты поддержки и другие параметры сайта.' },
]

export const LOG_LIMIT = 200
export const LOG_ACTIONS = { ban: 'Блокировка', unban: 'Разблокировка', view_as: 'Просмотр аккаунта' }
export const ROLE_LABELS = { client: 'Клиент', driver: 'Водитель', admin: 'Администратор' }
// Статусы брони — общие для сайта и правил Firestore (src/shared/tripStatus.js).
export { TRIP_STATUS_LIST as TRIP_STATUSES } from '../../shared/tripStatus.js'

// Склеивает имена классов, пропуская пустые значения.
export function cx(...classNames) {
  return classNames.filter(Boolean).join(' ')
}

export function includesText(values, needle) {
  if (!needle) return true
  return values.filter(Boolean).join(' ').toLowerCase().includes(needle)
}

export function toDate(value) {
  if (!value) return null
  const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDateTime(value) {
  if (!value) return '—'
  const date = toDate(value)
  return date
    ? date.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : String(value)
}

// «5 мин назад», «3 ч назад», «вчера», «12.12.2026».
export function timeAgo(value) {
  const date = toDate(value)
  if (!date) return '—'
  const minutes = Math.round((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'только что'
  if (minutes < 60) return `${minutes} мин назад`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} ч назад`
  if (hours < 48) return 'вчера'
  return date.toLocaleDateString('ru-RU')
}

export function daysAgoIso(days) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString()
}

// Дата в формате YYYY-MM-DD со сдвигом на days дней от сегодня.
export function shiftDay(today, days) {
  const date = new Date(`${today}T12:00:00`)
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// Выгрузка в CSV (с BOM, чтобы Excel правильно открыл кириллицу).
export function downloadCsv(filename, columns, rows) {
  const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const lines = [
    columns.map((column) => escape(column.label)).join(';'),
    ...rows.map((row) => columns.map((column) => escape(column.value(row))).join(';')),
  ]
  const bom = String.fromCharCode(0xfeff)
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
