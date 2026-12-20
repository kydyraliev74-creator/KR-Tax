import { useEffect, useRef, useState } from 'react'
import { auth } from '../../firebase.jsx'
import Markdown from './Markdown.jsx'
import styles from './AiChat.module.scss'

// Адрес серверной функции (functions/index.js). Можно переопределить в .env: VITE_CHAT_URL=...
const CHAT_URL = import.meta.env.VITE_CHAT_URL || 'https://europe-west1-kr-taxi-b87c5.cloudfunctions.net/chat'
const CONSENT_KEY = 'krtaxi-ai-consent-v2' // v2: обработку выполняет Groq — согласие спрашиваем заново
const MAX_STORED = 60
const MAX_LENGTH = 4000

const SUGGESTIONS = [
  'Как найти поездку в другой город?',
  'Как стать водителем на KR Taxi?',
  'Что взять с собой в дальнюю дорогу?',
  'Расскажи интересное о Кыргызстане',
]

function cx(...names) {
  return names.filter(Boolean).join(' ')
}

function storageKey(uid) {
  return `krtaxi-ai-chat-${uid}`
}

function loadHistory(uid) {
  if (!uid) return []
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(uid)) || '[]')
    return Array.isArray(saved) ? saved.filter((item) => item && typeof item.content === 'string') : []
  } catch {
    return []
  }
}

// Оригинальная иконка ассистента (собственный рисунок, без сторонних логотипов).
function AssistantIcon({ size = 22 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M12 2.5l1.9 4.6 4.6 1.9-4.6 1.9L12 15.5l-1.9-4.6L5.5 9l4.6-1.9L12 2.5z" fill="currentColor" />
      <path d="M18.5 14l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1zM6 15.5l.7 1.6 1.6.7-1.6.7L6 20.1l-.7-1.6-1.6-.7 1.6-.7.7-1.6z" fill="currentColor" opacity="0.75" />
    </svg>
  )
}

function AiChat({ user, theme, raised, onLogin }) {
  const uid = user?.id || ''
  const [open, setOpen] = useState(false)
  const [consent, setConsent] = useState(() => localStorage.getItem(CONSENT_KEY) === 'yes')
  const [agreeChecked, setAgreeChecked] = useState(false)
  const [messages, setMessages] = useState(() => loadHistory(uid))
  const [historyOwner, setHistoryOwner] = useState(uid)
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState('')
  const [copiedIndex, setCopiedIndex] = useState(-1)
  const abortRef = useRef(null)
  const listRef = useRef(null)
  const inputRef = useRef(null)

  // Сменился пользователь — показываем его собственную историю.
  if (historyOwner !== uid) {
    setHistoryOwner(uid)
    setMessages(loadHistory(uid))
    setError('')
  }

  // История хранится только на этом устройстве (сервер переписку не сохраняет).
  useEffect(() => {
    if (!uid) return
    if (messages.length) localStorage.setItem(storageKey(uid), JSON.stringify(messages.slice(-MAX_STORED)))
    else localStorage.removeItem(storageKey(uid))
  }, [messages, uid])

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, open])

  useEffect(() => {
    if (!open) return undefined
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handleKey)
    inputRef.current?.focus()
    return () => document.removeEventListener('keydown', handleKey)
  }, [open])

  useEffect(() => () => abortRef.current?.abort(), [])

  function autoResize(element) {
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, 140)}px`
  }

  function appendToLast(update) {
    setMessages((current) => {
      const next = [...current]
      const last = next[next.length - 1]
      if (last?.role === 'assistant') next[next.length - 1] = update(last)
      return next
    })
  }

  async function send(text) {
    const content = text.trim().slice(0, MAX_LENGTH)
    if (!content || streaming) return
    if (!auth.currentUser) {
      onLogin()
      return
    }

    const history = [...messages.filter((item) => !item.notice), { role: 'user', content }]
    setMessages([...messages, { role: 'user', content }, { role: 'assistant', content: '' }])
    setInput('')
    if (inputRef.current) inputRef.current.style.height = 'auto'
    setError('')
    setStreaming(true)

    const controller = new AbortController()
    abortRef.current = controller
    try {
      const token = await auth.currentUser.getIdToken()
      const response = await fetch(CHAT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ messages: history.map(({ role, content: body }) => ({ role, content: body })) }),
        signal: controller.signal,
      })

      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'Не удалось связаться с помощником. Попробуйте позже.')
      }

      // Читаем поток Server-Sent Events и дописываем ответ по мере генерации.
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const events = buffer.split('\n\n')
        buffer = events.pop()
        for (const raw of events) {
          const line = raw.split('\n').find((part) => part.startsWith('data: '))
          if (!line) continue
          const event = JSON.parse(line.slice(6))
          if (event.type === 'text') appendToLast((last) => ({ ...last, content: last.content + event.text }))
          else if (event.type === 'notice') appendToLast((last) => ({ ...last, note: event.text }))
          else if (event.type === 'error') throw new Error(event.text)
        }
      }
    } catch (sendError) {
      if (sendError.name !== 'AbortError') {
        setError(sendError instanceof Error ? sendError.message : 'Ошибка соединения.')
      }
    } finally {
      // Пустой ответ (ошибка до первого слова) не оставляем в истории.
      setMessages((current) => {
        const last = current[current.length - 1]
        return last?.role === 'assistant' && !last.content.trim() ? current.slice(0, -1) : current
      })
      setStreaming(false)
      abortRef.current = null
    }
  }

  function stop() {
    abortRef.current?.abort()
  }

  function clearChat() {
    if (!messages.length || !window.confirm('Очистить переписку на этом устройстве?')) return
    stop()
    setMessages([])
    setError('')
  }

  async function copyMessage(text, index) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedIndex(index)
      setTimeout(() => setCopiedIndex(-1), 1500)
    } catch {
      // буфер обмена недоступен — молча игнорируем
    }
  }

  function acceptConsent() {
    localStorage.setItem(CONSENT_KEY, 'yes')
    setConsent(true)
  }

  const lastMessage = messages[messages.length - 1]
  const waitingFirstToken = streaming && lastMessage?.role === 'assistant' && !lastMessage.content

  return (
    <div className={styles.root} data-theme={theme}>
      {!open && (
        <button
          type="button"
          className={cx(styles.fab, raised && styles.fabRaised)}
          onClick={() => setOpen(true)}
          aria-label="Открыть чат с ИИ-помощником"
        >
          <span className={styles.fabPulse} aria-hidden="true" />
          <AssistantIcon size={26} />
          <span className={styles.fabLabel}>Помощник</span>
        </button>
      )}

      {open && (
        <section className={styles.panel} role="dialog" aria-modal="false" aria-labelledby="ai-chat-title">
          <header className={styles.header}>
            <span className={styles.avatar}><AssistantIcon /></span>
            <div className={styles.headerText}>
              <h2 id="ai-chat-title">Помощник KR Taxi</h2>
              <p><span className={styles.onlineDot} aria-hidden="true" />ИИ-ассистент · отвечает за секунды</p>
            </div>
            {user && consent && (
              <button type="button" className={styles.iconButton} onClick={clearChat} aria-label="Очистить переписку" title="Очистить переписку">
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            )}
            <button type="button" className={styles.iconButton} onClick={() => setOpen(false)} aria-label="Закрыть чат" title="Закрыть">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
          </header>

          {!user ? (
            <div className={styles.gate}>
              <span className={styles.gateIcon}><AssistantIcon size={34} /></span>
              <h3>Пообщайтесь с ИИ-помощником</h3>
              <p>Задавайте вопросы о поездках, сайте или на любые другие темы. Чтобы защитить сервис от злоупотреблений, чат доступен после входа в аккаунт.</p>
              <button type="button" className={styles.primary} onClick={onLogin}>Войти в аккаунт</button>
            </div>
          ) : !consent ? (
            <div className={styles.gate}>
              <span className={styles.gateIcon}><AssistantIcon size={34} /></span>
              <h3>Перед началом</h3>
              <ul className={styles.terms}>
                <li>Вы общаетесь с <b>искусственным интеллектом</b>, а не с человеком. Ответы создаются автоматически открытой нейросетью через сервис Groq и <b>могут содержать ошибки</b> — проверяйте важную информацию.</li>
                <li>Ответы ИИ не являются юридической, медицинской или финансовой консультацией.</li>
                <li><b>Не отправляйте</b> пароли, коды из SMS, паспортные и банковские данные.</li>
                <li>Сообщения передаются для обработки сервису Groq. Сайт не хранит переписку на сервере — история сохраняется только на этом устройстве, её можно удалить в любой момент.</li>
                <li>Запрещено использовать чат для незаконных целей.</li>
              </ul>
              <label className={styles.agree}>
                <input type="checkbox" checked={agreeChecked} onChange={(event) => setAgreeChecked(event.target.checked)} />
                Мне есть 18 лет, я прочитал(а) условия и согласен(на) с ними
              </label>
              <button type="button" className={styles.primary} disabled={!agreeChecked} onClick={acceptConsent}>Начать общение</button>
            </div>
          ) : (
            <>
              <div className={styles.messages} ref={listRef} aria-live="polite">
                {!messages.length && (
                  <div className={styles.welcome}>
                    <span className={styles.welcomeIcon}><AssistantIcon size={30} /></span>
                    <h3>Здравствуйте, {String(user.name || '').split(' ')[0] || 'друг'}!</h3>
                    <p>Я ИИ-помощник KR Taxi. Спросите меня о поездках, работе сайта или о чём угодно.</p>
                    <div className={styles.suggestions}>
                      {SUGGESTIONS.map((suggestion) => (
                        <button key={suggestion} type="button" onClick={() => send(suggestion)}>{suggestion}</button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((message, index) => (
                  <div key={index} className={cx(styles.row, message.role === 'user' ? styles.rowUser : styles.rowBot)}>
                    {message.role === 'assistant' && <span className={styles.miniAvatar}><AssistantIcon size={14} /></span>}
                    <div className={cx(styles.bubble, message.role === 'user' ? styles.bubbleUser : styles.bubbleBot)}>
                      {message.role === 'assistant'
                        ? (message.content ? <Markdown text={message.content} /> : (
                          <span className={styles.typing} aria-label="Помощник печатает"><i /><i /><i /></span>
                        ))
                        : <p className={styles.plain}>{message.content}</p>}
                      {message.note && <p className={styles.note}>{message.note}</p>}
                      {message.role === 'assistant' && message.content && !(streaming && index === messages.length - 1) && (
                        <button type="button" className={styles.copy} onClick={() => copyMessage(message.content, index)}>
                          {copiedIndex === index ? 'Скопировано ✓' : 'Копировать'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {error && <p className={styles.error} role="alert">{error}</p>}
              </div>

              <form
                className={styles.composer}
                onSubmit={(event) => {
                  event.preventDefault()
                  send(input)
                }}
              >
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  maxLength={MAX_LENGTH}
                  placeholder="Напишите сообщение…"
                  aria-label="Сообщение для помощника"
                  onChange={(event) => {
                    setInput(event.target.value)
                    autoResize(event.target)
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                      event.preventDefault()
                      send(input)
                    }
                  }}
                />
                {streaming ? (
                  <button type="button" className={cx(styles.send, styles.stop)} onClick={stop} aria-label="Остановить ответ">
                    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /></svg>
                  </button>
                ) : (
                  <button type="submit" className={styles.send} disabled={!input.trim()} aria-label="Отправить">
                    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5L4 12z" fill="currentColor" /></svg>
                  </button>
                )}
              </form>
              <p className={styles.disclaimer}>
                {waitingFirstToken ? 'Помощник думает…' : 'ИИ может ошибаться. Не отправляйте личные данные.'}
              </p>
            </>
          )}
        </section>
      )}
    </div>
  )
}

export default AiChat
