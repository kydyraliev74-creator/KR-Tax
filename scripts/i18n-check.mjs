// Проверка переводов: находит фразы t('...') в src/, которых нет в ky.js или en.js.
// Запуск из папки krtax: npm run i18n
// Фразы, которые передаются в t() через переменную (подписи вкладок и т.п.),
// перечислены в src/shared/i18n/extraKeys.js — их скрипт тоже проверяет.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src')
const i18nDir = path.join(root, 'shared', 'i18n')

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return walk(full)
    return /\.(jsx?)$/.test(entry.name) ? [full] : []
  })
}

const keys = new Set()
for (const file of walk(root)) {
  if (file.startsWith(i18nDir)) continue
  const text = fs.readFileSync(file, 'utf8')
  for (const match of text.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)) keys.add(match[1].replace(/\\'/g, "'"))
}

const extraSource = fs.readFileSync(path.join(i18nDir, 'extraKeys.js'), 'utf8')
for (const match of extraSource.matchAll(/'((?:[^'\\]|\\.)*)'/g)) keys.add(match[1])

let missing = 0
for (const language of ['ky', 'en']) {
  const dictionary = (await import(pathToFileURL(path.join(i18nDir, `${language}.js`)).href)).default
  const absent = [...keys].filter((key) => !(key in dictionary))
  missing += absent.length
  if (absent.length) {
    console.log(`\n${language}.js — нет перевода (${absent.length}):`)
    absent.forEach((key) => console.log(`  '${key}': '',`))
  }
  const unused = Object.keys(dictionary).filter((key) => !keys.has(key))
  if (unused.length) console.log(`\n${language}.js — лишние (нигде не используются): ${unused.length}`)
}

console.log(missing ? `\nВсего без перевода: ${missing}` : `Все ${keys.size} фраз переведены на кыргызский и английский.`)
process.exit(missing ? 1 : 0)
