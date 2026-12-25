import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../../assets/components/svg/Icons.jsx'
import ChatComposer from './ChatComposer.jsx'
import ChatHeader from './ChatHeader.jsx'
import ChatLauncher from './ChatLauncher.jsx'
import ChatMessage from './ChatMessage.jsx'
import ChatWelcome from './ChatWelcome.jsx'
import { plainReply } from './chatTokens.js'
import { useGeminiChat } from './useGeminiChat.js'
import { useKeyboardViewport } from './useKeyboardViewport.js'
import { useReadAloud } from './useSpeech.js'
import styles from './AiChat.module.scss'
import { t } from '../../shared/i18n/i18n.js'

const CONSENT_KEY = 'krtaxi-ai-consent-gemini'

// ИИ-чат на Google Gemini: плавающая кнопка + окно чата.
// На телефоне окно открывается на весь экран, на компьютере его можно развернуть.
// onOpenAd(id) — открыть поездку, которую Айдана показала карточкой.
function AiChat({ user, ads = [], today, raised, onOpenAd }) {
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [consent, setConsent] = useState(() => localStorage.getItem(CONSENT_KEY) === 'yes')
  const [localError, setLocalError] = useState('')
  // Текст, который нужно вставить в поле ввода («Изменить вопрос»). key — чтобы сработало и для того же текста.
  const [draft, setDraft] = useState(null)
  const chat = useGeminiChat({ user, ads, today })
  const adsById = useMemo(() => new Map(ads.map((ad) => [String(ad.id), ad])), [ads])
  const speech = useReadAloud()
  const listRef = useRef(null)
  const stickRef = useRef(true)
  useKeyboardViewport(open)

  // Автопрокрутка вниз, пока пользователь сам не прокрутил историю вверх.
  useEffect(() => {
    const list = listRef.current
    if (list && stickRef.current) list.scrollTop = list.scrollHeight
  }, [chat.messages, open, chat.error])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.documentElement.dataset.chatOpen = 'true'
    return () => {
      document.removeEventListener('keydown', onKey)
      delete document.documentElement.dataset.chatOpen
    }
  }, [open])

  function acceptConsent() {
    localStorage.setItem(CONSENT_KEY, 'yes')
    setConsent(true)
  }

  function send(text, image) {
    setLocalError('')
    stickRef.current = true
    return chat.send(text, image)
  }

  function editLast() {
    speech.stop()
    const text = chat.editLast()
    if (text) setDraft({ text, key: Date.now() })
  }

  const error = localError || chat.error
  const lastBot = [...chat.messages].reverse().find((item) => item.role === 'assistant')
  const lastUser = [...chat.messages].reverse().find((item) => item.role === 'user')

  return (
    <div className={styles.root}>
      {!open && <ChatLauncher onOpen={() => setOpen(true)} raised={raised} />}

      {open && (
        <>
          {expanded && <div className={styles.scrim} onClick={() => setExpanded(false)} aria-hidden="true" />}
          <section className={styles.panel} data-expanded={expanded} role="dialog" aria-modal="false" aria-labelledby="ai-chat-title">
            <span className={styles.panelGlow} aria-hidden="true" />
            <ChatHeader
              streaming={chat.streaming}
              expanded={expanded}
              canClear={consent && chat.messages.length > 0}
              onClear={() => {
                speech.stop()
                chat.clear()
              }}
              onToggleExpand={() => setExpanded((value) => !value)}
              onClose={() => setOpen(false)}
            />

            <div
              className={styles.messages}
              ref={listRef}
              aria-live="polite"
              onScroll={(event) => {
                const list = event.currentTarget
                stickRef.current = list.scrollHeight - list.scrollTop - list.clientHeight < 80
              }}
            >
              {!chat.messages.length || !consent ? (
                <ChatWelcome user={user} consent={consent} onConsent={acceptConsent} onPick={(text) => send(text)} />
              ) : (
                chat.messages.map((message) => (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    isLast={message.id === lastBot?.id && lastBot === chat.messages[chat.messages.length - 1]}
                    isLastUser={message.id === lastUser?.id}
                    streaming={chat.streaming}
                    canSpeak={speech.supported}
                    speaking={speech.speakingId === message.id}
                    adsById={adsById}
                    today={today}
                    onSpeak={() => speech.toggle(message.id, plainReply(message.content))}
                    onRegenerate={chat.regenerate}
                    onEdit={editLast}
                    onPick={(text) => send(text)}
                    onOpenTrip={(id) => onOpenAd?.(id)}
                  />
                ))
              )}
              {error && (
                <div className={styles.error} role="alert">
                  <span>{error}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setLocalError('')
                      chat.dismissError()
                    }}
                    aria-label={t('Скрыть ошибку')}
                  >
                    <Icon name="close" size={14} />
                  </button>
                </div>
              )}
            </div>

            {consent && (
              <ChatComposer
                streaming={chat.streaming}
                disabled={!consent}
                onSend={send}
                onStop={chat.stop}
                onError={setLocalError}
                focusKey={open}
                draft={draft}
              />
            )}
            <p className={styles.disclaimer}>{t('ИИ может ошибаться. Не отправляйте личные данные.')}</p>
          </section>
        </>
      )}
    </div>
  )
}

export default AiChat
