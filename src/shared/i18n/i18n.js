import { useSyncExternalStore } from 'react'
import en from './en.js'
import ky from './ky.js'

// Языки сайта. Русский — основной: тексты в коде пишутся по-русски,
// а ky.js и en.js хранят переводы «русская фраза → перевод».
export const LANGUAGES = [
  { code: 'ky', short: 'КЫР', name: 'Кыргызча', locale: 'ky-KG' },
  { code: 'ru', short: 'РУС', name: 'Русский', locale: 'ru-RU' },
  { code: 'en', short: 'ENG', name: 'English', locale: 'en-US' },
]

const DICTIONARIES = { ky, en }
const STORAGE_KEY = 'krtax-lang'
const listeners = new Set()

function isLanguage(code) {
  return LANGUAGES.some((language) => language.code === code)
}

function initialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isLanguage(saved)) return saved
  } catch {
    // localStorage недоступен (приватный режим) — берём язык браузера
  }
  const browser = (navigator.language || '').slice(0, 2).toLowerCase()
  if (browser === 'ky') return 'ky'
  if (browser === 'en') return 'en'
  return 'ru'
}

let current = initialLanguage()
document.documentElement.lang = current

export function getLanguage() {
  return current
}

// Локаль для дат и чисел: 'ru-RU', 'ky-KG' или 'en-US'.
export function getLocale() {
  return LANGUAGES.find((language) => language.code === current).locale
}

export function setLanguage(code) {
  if (!isLanguage(code) || code === current) return
  current = code
  document.documentElement.lang = code
  try {
    localStorage.setItem(STORAGE_KEY, code)
  } catch {
    // не страшно: язык просто не запомнится
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Перевод фразы на выбранный язык. Если перевода нет — показывается русский текст.
// Подстановки: t('Свободно мест: {count}', { count: 3 }).
export function t(text, params) {
  const translated = DICTIONARIES[current]?.[text] ?? text
  if (!params) return translated
  return translated.replace(/\{(\w+)\}/g, (match, key) => (key in params ? String(params[key]) : match))
}

// Хук: компонент перерисуется, когда пользователь сменит язык.
export function useLanguage() {
  const language = useSyncExternalStore(subscribe, getLanguage)
  return { language, setLanguage }
}
