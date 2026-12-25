// Демо-режим: показывает на сайте вымышленные поездки, водителей и старые новости,
// чтобы продемонстрировать все функции (например, на защите проекта).
// Данные НЕ пишутся в Firestore и видны только в браузере.
//
// Как включить / выключить:
//   • по умолчанию — константа DEMO_DEFAULT ниже (true — включён);
//   • в адресе сайта: ...?demo=1 — включить, ...?demo=0 — выключить (запоминается в браузере).
// Когда сайт заработает «по-настоящему», поставьте DEMO_DEFAULT = false.

export const DEMO_DEFAULT = true
const STORAGE_KEY = 'krtaxi-demo'

export function isDemoEnabled() {
  try {
    const param = new URLSearchParams(window.location.search).get('demo')
    if (param === '1' || param === '0') localStorage.setItem(STORAGE_KEY, param)
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === '1') return true
    if (saved === '0') return false
  } catch {
    // localStorage недоступен — используем значение по умолчанию
  }
  return DEMO_DEFAULT
}
