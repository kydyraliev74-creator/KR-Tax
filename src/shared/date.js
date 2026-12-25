import { getLanguage, t } from './i18n/i18n.js'
// Сегодняшняя дата в формате YYYY-MM-DD (так же хранится поле date в объявлениях).
export function getToday() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

const MONTHS = {
  ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  ky: ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
}

// Короткая подпись даты для карточек: «Сегодня», «Завтра» или «24 дек».
export function formatDayLabel(date, today = getToday()) {
  if (!date) return ''
  if (date === today) return t('Сегодня')
  const [year, month, day] = date.split('-').map(Number)
  if (!year || !month || !day) return date
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  if (year === tomorrow.getFullYear() && month === tomorrow.getMonth() + 1 && day === tomorrow.getDate()) return t('Завтра')
  return `${day} ${MONTHS[getLanguage()][month - 1]}`
}
