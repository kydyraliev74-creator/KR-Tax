import { useEffect, useRef, useState } from 'react'
import { describeGeminiError, streamGeminiReply } from './gemini.js'
import { buildSystemPrompt } from './prompt.js'
import { t } from '../../shared/i18n/i18n.js'

const MAX_STORED = 80 // сколько сообщений хранить на устройстве
const MAX_HISTORY = 30 // сколько последних сообщений отправлять ИИ как контекст
const MAX_IMAGES_IN_CONTEXT = 3
export const MAX_MESSAGE_LENGTH = 6000

function storageKey(uid) {
  return `krtaxi-gemini-chat-${uid || 'guest'}`
}

function loadHistory(uid) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(uid)) || '[]')
    return Array.isArray(saved) ? saved.filter((item) => item && typeof item.content === 'string' && item.content) : []
  } catch {
    return []
  }
}

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

// Сообщение сайта → формат Gemini. Фото отправляем только для последних нескольких сообщений.
function toGeminiHistory(messages) {
  let imagesLeft = MAX_IMAGES_IN_CONTEXT
  const history = messages
    .filter((item) => item.content || item.image)
    .slice(-MAX_HISTORY)
    .reverse()
    .map((item) => {
      const parts = []
      if (item.image && imagesLeft > 0) {
        parts.push({ inlineData: { mimeType: item.image.mimeType, data: item.image.data } })
        imagesLeft -= 1
      }
      parts.push({ text: item.content || (item.hadImage ? '[фото]' : '…') })
      return { role: item.role === 'user' ? 'user' : 'model', parts }
    })
    .reverse()
  while (history.length && history[0].role !== 'user') history.shift()
  return history
}

// Вся логика чата с Gemini: история (хранится только в этом браузере), отправка, поток ответа,
// «Стоп», «Ответить заново», очистка. Переписка на сервере сайта не сохраняется.
export function useGeminiChat({ user, ads, today }) {
  const uid = user?.id || ''
  const [messages, setMessages] = useState(() => loadHistory(uid))
  const [owner, setOwner] = useState(uid)
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState('')
  const abortRef = useRef(null)

  // Сменился пользователь — показываем его собственную историю.
  if (owner !== uid) {
    setOwner(uid)
    setMessages(loadHistory(uid))
    setError('')
  }

  useEffect(() => {
    const stored = messages
      .filter((item) => item.content && !item.pending)
      .slice(-MAX_STORED)
      .map((item) => {
        const saved = { ...item, hadImage: item.hadImage || Boolean(item.image) }
        delete saved.image
        delete saved.pending
        return saved
      })
    if (stored.length) localStorage.setItem(storageKey(uid), JSON.stringify(stored))
    else localStorage.removeItem(storageKey(uid))
  }, [messages, uid])

  useEffect(() => () => abortRef.current?.abort(), [])

  function updateMessage(id, patch) {
    setMessages((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  async function ask(baseMessages, userMessage) {
    const replyId = newId()
    setMessages([...baseMessages, { id: replyId, role: 'assistant', content: '', pending: true }])
    setError('')
    setStreaming(true)
    const controller = new AbortController()
    abortRef.current = controller

    const parts = []
    if (userMessage.image) parts.push({ inlineData: { mimeType: userMessage.image.mimeType, data: userMessage.image.data } })
    parts.push({ text: userMessage.content || t('Что на этом фото?') })

    try {
      const result = await streamGeminiReply({
        history: toGeminiHistory(baseMessages.slice(0, -1)),
        parts,
        systemInstruction: buildSystemPrompt({ user, ads, today }),
        signal: controller.signal,
        onText: (text) => updateMessage(replyId, { content: text }),
      })
      const note = result.finishReason === 'MAX_TOKENS'
        ? t('Ответ получился очень длинным и оборвался. Напишите «продолжи».')
        : ''
      updateMessage(replyId, {
        content: result.text || t('Хм, у меня не нашлось ответа. Попробуете переформулировать?'),
        sources: result.sources,
        searchHtml: result.searchHtml,
        note,
        pending: false,
      })
    } catch (askError) {
      if (askError?.name === 'AbortError' || controller.signal.aborted) {
        setMessages((current) => current
          .map((item) => (item.id === replyId ? { ...item, pending: false, note: item.content ? t('Ответ остановлен.') : '' } : item))
          .filter((item) => item.id !== replyId || item.content))
      } else {
        console.warn('Gemini error', askError)
        setError(describeGeminiError(askError))
        setMessages((current) => current
          .map((item) => (item.id === replyId ? { ...item, pending: false } : item))
          .filter((item) => item.id !== replyId || item.content))
      }
    } finally {
      setStreaming(false)
      abortRef.current = null
    }
  }

  function send(text, image) {
    const content = String(text || '').trim().slice(0, MAX_MESSAGE_LENGTH)
    if ((!content && !image) || streaming) return false
    const userMessage = { id: newId(), role: 'user', content, image: image || undefined, createdAt: Date.now() }
    ask([...messages, userMessage], userMessage)
    return true
  }

  // «Ответить заново»: убираем последний ответ и снова отправляем последний вопрос.
  function regenerate() {
    if (streaming) return
    let lastUser = messages.length - 1
    while (lastUser >= 0 && messages[lastUser].role !== 'user') lastUser -= 1
    if (lastUser < 0) return
    const base = messages.slice(0, lastUser + 1)
    ask(base, base[lastUser])
  }

  // «Изменить вопрос»: убираем последний вопрос и ответ на него, возвращаем текст вопроса в поле ввода.
  function editLast() {
    if (streaming) return ''
    let lastUser = messages.length - 1
    while (lastUser >= 0 && messages[lastUser].role !== 'user') lastUser -= 1
    if (lastUser < 0) return ''
    const text = messages[lastUser].content
    setMessages(messages.slice(0, lastUser))
    setError('')
    return text
  }

  function stop() {
    abortRef.current?.abort()
  }

  function clear() {
    stop()
    setMessages([])
    setError('')
  }

  return { messages, streaming, error, send, regenerate, editLast, stop, clear, dismissError: () => setError('') }
}
