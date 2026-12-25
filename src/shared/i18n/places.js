import { getLanguage } from './i18n.js'

// Названия мест хранятся в базе по-русски. Здесь — как показать их на выбранном языке.
// Области переведены вручную, остальное в английской версии пишется латиницей (транслитерация).

const OBLASTS = {
  'Баткенская область': { ky: 'Баткен облусу', en: 'Batken Region' },
  'Джалал-Абадская область': { ky: 'Жалал-Абад облусу', en: 'Jalal-Abad Region' },
  'Иссык-Кульская область': { ky: 'Ысык-Көл облусу', en: 'Issyk-Kul Region' },
  'Нарынская область': { ky: 'Нарын облусу', en: 'Naryn Region' },
  'Ошская область': { ky: 'Ош облусу', en: 'Osh Region' },
  'Таласская область': { ky: 'Талас облусу', en: 'Talas Region' },
  'Чуйская область': { ky: 'Чүй облусу', en: 'Chuy Region' },
}

// Короткие названия областей (без слова «область») — для подписей на карте.
const OBLAST_SHORT = {
  'Баткенская': { ky: 'Баткен', en: 'Batken' },
  'Джалал-Абадская': { ky: 'Жалал-Абад', en: 'Jalal-Abad' },
  'Иссык-Кульская': { ky: 'Ысык-Көл', en: 'Issyk-Kul' },
  'Нарынская': { ky: 'Нарын', en: 'Naryn' },
  'Ошская': { ky: 'Ош', en: 'Osh' },
  'Таласская': { ky: 'Талас', en: 'Talas' },
  'Чуйская': { ky: 'Чүй', en: 'Chuy' },
}

const LETTERS = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
  х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  ң: 'ng', ө: 'o', ү: 'u',
}

// «Бишкек» → «Bishkek», «Джалал-Абад» → «Jalal-Abad».
export function transliterate(text) {
  return String(text)
    .replace(/Дж/g, 'J').replace(/дж/g, 'j')
    .replace(/[А-Яа-яЁёҢңӨөҮү]/g, (char) => {
      const lower = char.toLowerCase()
      const latin = LETTERS[lower] ?? char
      return char === lower ? latin : latin.charAt(0).toUpperCase() + latin.slice(1)
    })
}

// Короткое название без слова «область» / «район»: «Баткенская», «Batken», «Ысык-Көл».
export function shortPlaceName(name) {
  return placeName(name)?.replace(/ (область|район|облусу|району|Region|District)$/, '')
}

// Название области, района, города или села на выбранном языке.
export function placeName(name) {
  const language = getLanguage()
  if (!name || language === 'ru') return name
  if (OBLASTS[name]) return OBLASTS[name][language]
  if (OBLAST_SHORT[name]) return OBLAST_SHORT[name][language]
  if (language === 'ky') {
    // Районы: «Тюпский район» → «Тюп району»; города и сёла остаются как есть.
    const district = name.match(/^(.+?)(?:ский|цкий|ской) район$/)
    return district ? `${district[1]} району` : name
  }
  const district = name.match(/^(.+?)(?:ский|цкий|ской)? район$/)
  if (district) return `${transliterate(district[1])} District`
  const oblast = name.match(/^(.+?) область$/)
  if (oblast) return `${transliterate(oblast[1])} Region`
  return transliterate(name)
}
