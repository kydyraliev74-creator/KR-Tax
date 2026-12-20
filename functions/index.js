// Серверная часть ИИ-чата KR Taxi (Firebase Cloud Functions v2) на бесплатном API Groq.
// ВНИМАНИЕ: Cloud Functions работают только на платном тарифе Firebase (Blaze). На бесплатном
// тарифе Spark эта функция не деплоится, и ИИ-чат на сайте недоступен.
// Ключ Groq хранится в Secret Manager и никогда не попадает в браузер.
// Переписку сервер не сохраняет.

import Groq from 'groq-sdk'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { defineSecret } from 'firebase-functions/params'
import { onRequest } from 'firebase-functions/v2/https'

initializeApp()

const GROQ_API_KEY = defineSecret('GROQ_API_KEY')

// Цепочка бесплатных моделей Groq: если у первой исчерпан бесплатный лимит (ошибка 429)
// или она недоступна, запрос автоматически уходит на следующую.
const MODELS = [
  'openai/gpt-oss-120b', // самая умная, хорошо понимает русский
  'llama-3.3-70b-versatile', // запасная
  'llama-3.1-8b-instant', // самая быстрая, с самым большим бесплатным лимитом
]
const MAX_HISTORY = 20 // последних реплик, которые отправляются модели
const MAX_MESSAGE_LENGTH = 4000 // символов в одном сообщении
const MAX_OUTPUT_TOKENS = 2048

const ALLOWED_ORIGINS = [
  /^http:\/\/localhost:\d+$/,
  /^http:\/\/127\.0\.0\.1:\d+$/,
  /^https:\/\/kr-taxi-b87c5\.(web\.app|firebaseapp\.com)$/,
]

const SYSTEM_PROMPT = `Ты — «Помощник KR Taxi», ИИ-ассистент сайта KR Taxi: доски объявлений о междугородних поездках по Кыргызстану (водители публикуют поездки, пассажиры находят их и связываются с водителем напрямую по телефону, WhatsApp или Telegram).

Как отвечать:
- Отвечай на языке пользователя (обычно русский или кыргызский), дружелюбно, понятно и по делу. Используй короткие абзацы и списки, когда это помогает.
- Ты можешь общаться на любые обычные темы и отвечать на общие вопросы, но особенно помогай с сайтом: как найти поездку (вкладки «Сегодня», «По дате», карта «Куда ехать?» с выбором области и района), как зарегистрироваться (по номеру телефона с паролем или через Gmail), как водителю добавить объявление (вкладка «Мои объявления», кнопка «Добавить»), как оставить отзыв о поездке.
- Ты не видишь объявления, цены, профили и данные пользователей сайта и не можешь бронировать поездки. Не придумывай конкретные поездки, цены, телефоны, расписания и правила сайта — честно скажи, что этого не знаешь, и подскажи, где посмотреть на сайте.
- Всегда честно признавай, что ты ИИ, если спрашивают. Не выдавай себя за человека, водителя или сотрудника.

Ограничения:
- Юридические, медицинские, финансовые и налоговые вопросы: давай только общую справочную информацию и рекомендуй обратиться к профильному специалисту. Не давай окончательных заключений.
- Не помогай с незаконными действиями, мошенничеством, обходом законов Кыргызской Республики, насилием, оскорблениями и дискриминацией.
- Авторские права: не воспроизводи дословно и объёмно чужие защищённые тексты (книги, статьи, тексты песен, сценарии). Можно кратко пересказать своими словами или привести очень короткую цитату с указанием источника.
- Не проси у пользователя пароли, коды из SMS, паспортные и банковские данные. Если пользователь их прислал — посоветуй не делиться ими.
- В экстренной ситуации (ДТП, угроза жизни) сразу советуй звонить по номеру 112 (единый номер экстренных служб КР), 102 (милиция) или 103 (скорая помощь).`

const groqClient = { current: null }
function getClient() {
  groqClient.current ??= new Groq({ apiKey: GROQ_API_KEY.value(), maxRetries: 0 })
  return groqClient.current
}

// Проверяем историю, пришедшую из браузера: только user/assistant, только текст, с лимитами длины.
function sanitizeMessages(raw) {
  if (!Array.isArray(raw)) return null
  const messages = raw
    .filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')
    .map((item) => ({ role: item.role, content: item.content.trim().slice(0, MAX_MESSAGE_LENGTH) }))
    .filter((item) => item.content)
    .slice(-MAX_HISTORY)
  while (messages.length && messages[0].role !== 'user') messages.shift()
  if (!messages.length || messages[messages.length - 1].role !== 'user') return null
  return messages
}

// Ошибки, при которых имеет смысл попробовать следующую модель.
function shouldTryNextModel(error) {
  return error instanceof Groq.RateLimitError
    || error instanceof Groq.NotFoundError
    || error instanceof Groq.InternalServerError
    || error instanceof Groq.APIConnectionError
    || (error instanceof Groq.BadRequestError && /model/i.test(error.message))
}

// Открывает поток ответа на первой доступной модели из цепочки.
async function openStream(messages, signal) {
  let lastError
  for (const model of MODELS) {
    try {
      return await getClient().chat.completions.create(
        {
          model,
          messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
          max_completion_tokens: MAX_OUTPUT_TOKENS,
          temperature: 0.6,
          stream: true,
          // Модели gpt-oss рассуждают перед ответом: низкий уровень — быстрее и меньше расход лимита.
          ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low', include_reasoning: false } : {}),
        },
        { signal },
      )
    } catch (error) {
      lastError = error
      if (signal.aborted || !shouldTryNextModel(error)) throw error
      console.warn(`model ${model} unavailable, trying next:`, error.status || error.message)
    }
  }
  throw lastError
}

function sendEvent(response, data) {
  response.write(`data: ${JSON.stringify(data)}\n\n`)
}

export const chat = onRequest(
  {
    region: 'europe-west1',
    secrets: [GROQ_API_KEY],
    cors: ALLOWED_ORIGINS,
    timeoutSeconds: 300,
    memory: '256MiB',
    maxInstances: 10,
  },
  async (request, response) => {
    if (request.method !== 'POST') {
      response.status(405).json({ error: 'Метод не поддерживается.' })
      return
    }

    // Чат доступен вошедшим пользователям: так бесплатную квоту Groq не израсходуют боты.
    const token = String(request.headers.authorization || '').replace(/^Bearer\s+/i, '')
    try {
      await getAuth().verifyIdToken(token)
    } catch {
      response.status(401).json({ error: 'Войдите в аккаунт, чтобы пользоваться чатом.' })
      return
    }

    const messages = sanitizeMessages(request.body?.messages)
    if (!messages) {
      response.status(400).json({ error: 'Пустое или некорректное сообщение.' })
      return
    }

    // Пользователь закрыл чат или нажал «Стоп» — прекращаем генерацию.
    const controller = new AbortController()
    response.on('close', () => {
      if (!response.writableEnded) controller.abort()
    })

    let stream
    try {
      stream = await openStream(messages, controller.signal)
    } catch (error) {
      if (controller.signal.aborted) return
      console.error('groq error', error)
      const busy = error instanceof Groq.RateLimitError
      response.status(busy ? 429 : 502).json({
        error: busy
          ? 'Бесплатный лимит нейросети на эту минуту исчерпан. Подождите немного и попробуйте снова.'
          : error instanceof Groq.AuthenticationError
            ? 'Чат не настроен: проверьте ключ GROQ_API_KEY на сервере.'
            : 'ИИ временно недоступен. Попробуйте ещё раз через минуту.',
      })
      return
    }

    // Ответ стримится в браузер как Server-Sent Events.
    response.set({
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    })
    response.flushHeaders?.()

    try {
      let finishReason = null
      for await (const chunk of stream) {
        const choice = chunk.choices?.[0]
        const text = choice?.delta?.content
        if (text) sendEvent(response, { type: 'text', text })
        if (choice?.finish_reason) finishReason = choice.finish_reason
      }
      if (finishReason === 'length') {
        sendEvent(response, { type: 'notice', text: 'Ответ получился слишком длинным и был сокращён. Попросите продолжить.' })
      } else if (finishReason === 'content_filter') {
        sendEvent(response, { type: 'notice', text: 'На этот запрос я не могу ответить. Попробуйте переформулировать вопрос.' })
      }
      sendEvent(response, { type: 'done' })
    } catch (error) {
      if (controller.signal.aborted) return
      console.error('groq stream error', error)
      sendEvent(response, { type: 'error', text: 'Связь с нейросетью прервалась. Попробуйте ещё раз.' })
    } finally {
      response.end()
    }
  },
)
