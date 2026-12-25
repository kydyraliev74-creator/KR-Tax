// Подключение к Google Gemini через Firebase AI Logic (бесплатный «Gemini Developer API»).
// Работает на бесплатном тарифе Firebase Spark: без Cloud Functions и без секретных ключей
// в коде — запросы идут через прокси Firebase, ключ Gemini хранится у Firebase.
// Однократная настройка (делает владелец): Firebase Console → AI Logic → «Начать» →
// «Gemini Developer API». Подробности — в AGENTS.md, раздел «ИИ-чат».
import { AIError, getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai'
import { app } from '../../firebase.jsx'
import { t } from '../../shared/i18n/i18n.js'

// Модели по порядку: если у первой кончился бесплатный лимит (429) или её нет (404),
// запрос автоматически уходит на следующую. Список можно менять без правок остального кода.
export const GEMINI_MODELS = ['gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite']

const GENERATION_CONFIG = {
  temperature: 0.9, // «живость» речи: выше — разнообразнее, ниже — суше
  topP: 0.95,
  maxOutputTokens: 4096,
}

let aiInstance = null
function getAi() {
  aiInstance ??= getAI(app, { backend: new GoogleAIBackend() })
  return aiInstance
}

// Модель, на которой ответ получился в прошлый раз (чтобы не стучаться в исчерпанную).
let preferredIndex = 0

function statusOf(error) {
  return error?.customErrorData?.status || 0
}

// Человеческий текст ошибки для чата.
export function describeGeminiError(error) {
  const text = `${error?.message || ''}`
  if (error instanceof AIError && error.code === 'api-not-enabled') {
    return t('ИИ ещё не включён в Firebase. Владельцу сайта: Firebase Console → AI Logic → «Начать» → выберите «Gemini Developer API». Через пару минут чат заработает.')
  }
  if (/API key|PERMISSION_DENIED|firebasevertexai|generativelanguage/i.test(text) && statusOf(error) === 403) {
    return t('Нет доступа к Gemini. Владельцу сайта: проверьте, что в Firebase Console → AI Logic включён «Gemini Developer API».')
  }
  if (statusOf(error) === 429) return t('Сейчас слишком много вопросов, бесплатный лимит на минуту исчерпан. Подождите минутку и спросите снова 🙏')
  if (error instanceof AIError && error.code === 'fetch-error' && !navigator.onLine) return t('Похоже, пропал интернет. Проверьте подключение и попробуйте ещё раз.')
  if (/SAFETY|blocked/i.test(text)) return t('На это я ответить не могу. Давайте попробуем сформулировать иначе?')
  return t('Не получилось связаться с ИИ. Попробуйте ещё раз через минуту.')
}

function shouldTryNextModel(error) {
  const status = statusOf(error)
  return status === 404 || status === 429 || status >= 500 || /not found|is not supported|unavailable/i.test(error?.message || '')
}

// Источники из поиска Google (если модель искала в интернете).
function collectSources(chunk, sources) {
  const metadata = chunk?.candidates?.[0]?.groundingMetadata
  if (!metadata) return
  for (const item of metadata.groundingChunks || []) {
    const uri = item.web?.uri
    if (uri && !sources.list.some((source) => source.uri === uri)) sources.list.push({ uri, title: item.web.title || uri })
  }
  if (metadata.searchEntryPoint?.renderedContent) sources.searchHtml = metadata.searchEntryPoint.renderedContent
}

function safeText(chunk) {
  try {
    return chunk.text()
  } catch {
    return ''
  }
}

/**
 * Отправляет сообщение и стримит ответ по кусочкам.
 * history — прошлые реплики в формате Gemini: [{ role: 'user' | 'model', parts: [...] }]
 * parts — новое сообщение: [{ text }, { inlineData: { mimeType, data } }]
 * onText(fullTextSoFar) вызывается по мере генерации. Возвращает { text, sources, searchHtml, model, finishReason }.
 */
export async function streamGeminiReply({ history, parts, systemInstruction, useSearch = true, signal, onText }) {
  let lastError
  for (let step = 0; step < GEMINI_MODELS.length; step += 1) {
    const index = (preferredIndex + step) % GEMINI_MODELS.length
    const modelName = GEMINI_MODELS[index]
    // Сначала пробуем с поиском Google (свежие данные: погода, новости, дороги), затем без него.
    for (const withSearch of useSearch ? [true, false] : [false]) {
      let text = ''
      try {
        const model = getGenerativeModel(getAi(), {
          model: modelName,
          systemInstruction,
          generationConfig: GENERATION_CONFIG,
          ...(withSearch ? { tools: [{ googleSearch: {} }] } : {}),
        })
        const chat = model.startChat({ history })
        const result = await chat.sendMessageStream(parts, { signal })
        const sources = { list: [], searchHtml: '' }
        let finishReason = ''
        for await (const chunk of result.stream) {
          const piece = safeText(chunk)
          if (piece) {
            text += piece
            onText(text)
          }
          collectSources(chunk, sources)
          finishReason = chunk?.candidates?.[0]?.finishReason || finishReason
        }
        preferredIndex = index
        return { text, sources: sources.list.slice(0, 6), searchHtml: sources.searchHtml, model: modelName, finishReason }
      } catch (error) {
        if (signal?.aborted || error?.name === 'AbortError') throw error
        if (error instanceof AIError && error.code === 'api-not-enabled') throw error
        // Ответ уже начал печататься — повторять нельзя, иначе текст задвоится.
        if (text) throw error
        lastError = error
        if (shouldTryNextModel(error)) break
        // Иная ошибка с поиском — повторим эту же модель без поиска.
        if (!withSearch) break
      }
    }
  }
  throw lastError
}
