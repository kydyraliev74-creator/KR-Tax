import { getLanguage, t } from './i18n/i18n.js'

// Склонение по числу: plural(5, 'поездка', 'поездки', 'поездок') → 'поездок'.
// Для английского: 1 trip / 5 trips, для кыргызского форма одна (5 сапар).
export function plural(count, one, few, many) {
  const language = getLanguage()
  if (language === 'en') return t(count === 1 ? one : many)
  if (language === 'ky') return t(one)
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}
