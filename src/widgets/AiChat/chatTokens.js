// Служебные метки в ответах Айданы (как их писать, сказано в prompt.js):
// [[trip:ID]] — карточка поездки, [[suggest: А | Б | В]] — кнопки-подсказки под ответом.

const SUGGEST = /\[\[\s*suggest\s*:([^\]]*)\]\]/i
const TRIP_ANYWHERE = /\s*\[\[\s*trip\s*:\s*([\w-]+)\s*\]\]\s*/gi
export const TRIP_LINE = /^\s*\[\[trip:([\w-]+)\]\]\s*$/

// Делит ответ на текст и подсказки. Пока ответ печатается, недописанная метка в конце скрывается.
export function splitReply(content = '') {
  let text = content
  let suggestions = []
  const match = text.match(SUGGEST)
  if (match) {
    suggestions = match[1].split('|').map((item) => item.trim()).filter(Boolean).slice(0, 3)
    text = text.replace(SUGGEST, '')
  }
  text = text
    .replace(/\[\[[^\]]*\]?$/, '')
    // Карточку поездки всегда ставим отдельной строкой, даже если ИИ написал метку посреди фразы.
    .replace(TRIP_ANYWHERE, '\n[[trip:$1]]\n')
    .trim()
  return { text, suggestions }
}

// Текст без меток — для «Копировать» и «Озвучить».
export function plainReply(content) {
  return splitReply(content).text.replace(/\[\[trip:[\w-]+\]\]/g, '').replace(/\n{3,}/g, '\n\n').trim()
}
