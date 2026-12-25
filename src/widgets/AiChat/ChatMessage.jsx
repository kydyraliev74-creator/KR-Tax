import { useState } from 'react'
import Icon from '../../assets/components/svg/Icons.jsx'
import AiOrb from './AiOrb.jsx'
import ChatSources from './ChatSources.jsx'
import ChatSuggestions from './ChatSuggestions.jsx'
import ChatTripCard from './ChatTripCard.jsx'
import Markdown from './Markdown.jsx'
import { plainReply, splitReply } from './chatTokens.js'
import styles from './AiChat.module.scss'
import { getLocale, t } from '../../shared/i18n/i18n.js'

const THINKING = ['Думаю', 'Подбираю слова', 'Уточняю детали', 'Почти готово']

function formatTime(value) {
  return value ? new Date(value).toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit' }) : ''
}

// Одно сообщение.
// Пользователь: пузырь и (у последнего вопроса) кнопка «Изменить».
// Айдана: текст с карточками поездок, источники, кнопки «Копировать / Озвучить / Заново»
// и подсказки следующих вопросов под последним ответом.
function ChatMessage({
  message, isLast, isLastUser, streaming, speaking, canSpeak, adsById, today,
  onSpeak, onRegenerate, onEdit, onPick, onOpenTrip,
}) {
  const [copied, setCopied] = useState(false)
  const mine = message.role === 'user'
  const typing = message.pending && !message.content
  const live = message.pending && message.content

  async function copy() {
    try {
      await navigator.clipboard.writeText(plainReply(message.content))
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // буфер обмена недоступен
    }
  }

  if (mine) {
    return (
      <div className={`${styles.row} ${styles.rowUser}`}>
        {isLastUser && !streaming && (
          <button type="button" className={styles.editButton} onClick={onEdit} title={t('Изменить вопрос')} aria-label={t('Изменить вопрос')}>
            <Icon name="edit" size={14} />
          </button>
        )}
        <div className={`${styles.bubble} ${styles.bubbleUser}`}>
          {message.image && <img className={styles.attached} src={message.image.preview} alt={t('Прикреплённое фото')} />}
          {!message.image && message.hadImage && <span className={styles.imageNote}><Icon name="image" size={14} />{t('фото')}</span>}
          {message.content && <p className={styles.plain}>{message.content}</p>}
          <time className={styles.time}>{formatTime(message.createdAt)}</time>
        </div>
      </div>
    )
  }

  const { text, suggestions } = splitReply(message.content)
  const renderTrip = (id) => {
    const ad = adsById.get(id)
    return ad ? <ChatTripCard ad={ad} today={today} onOpen={onOpenTrip} /> : null
  }

  return (
    <div className={`${styles.row} ${styles.rowBot}`}>
      <AiOrb size={30} state={message.pending ? 'thinking' : speaking ? 'speaking' : 'idle'} />
      <div className={styles.botBody}>
        <div className={`${styles.bubble} ${styles.bubbleBot}`} data-live={Boolean(live)}>
          {typing ? (
            <span className={styles.thinking} aria-label={t('Айдана думает')}>
              <span className={styles.thinkingText}>
                {THINKING.map((word) => <span key={word}>{t(word)}…</span>)}
              </span>
            </span>
          ) : (
            <Markdown text={text} renderTrip={renderTrip} />
          )}
          {message.note && <p className={styles.note}>{message.note}</p>}
        </div>
        {!message.pending && <ChatSources sources={message.sources} searchHtml={message.searchHtml} />}
        {!message.pending && message.content && (
          <div className={styles.actions}>
            <button type="button" onClick={copy} title={t('Копировать')} aria-label={t('Копировать ответ')}>
              <Icon name={copied ? 'check' : 'copy'} size={15} />
            </button>
            {canSpeak && (
              <button type="button" onClick={onSpeak} data-active={speaking} title={speaking ? t('Остановить') : t('Озвучить')} aria-label={speaking ? t('Остановить озвучку') : t('Прочитать вслух')}>
                <Icon name={speaking ? 'stop' : 'speaker'} size={15} />
              </button>
            )}
            {isLast && !streaming && (
              <button type="button" onClick={onRegenerate} title={t('Ответить заново')} aria-label={t('Ответить заново')}>
                <Icon name="refresh" size={15} />
              </button>
            )}
          </div>
        )}
        {isLast && !message.pending && !streaming && <ChatSuggestions items={suggestions} onPick={onPick} />}
      </div>
    </div>
  )
}

export default ChatMessage
