import Icon from '../../assets/components/svg/Icons.jsx'
import AiOrb from './AiOrb.jsx'
import { ASSISTANT_NAME } from './prompt.js'
import styles from './AiChat.module.scss'
import { t } from '../../shared/i18n/i18n.js'

// Шапка чата: орб, имя, статус и кнопки «Новый чат», «Развернуть», «Закрыть».
function ChatHeader({ streaming, expanded, canClear, onClear, onToggleExpand, onClose }) {
  return (
    <header className={styles.header}>
      <AiOrb size={42} state={streaming ? 'thinking' : 'idle'} />
      <div className={styles.headerText}>
        <h2 id="ai-chat-title">{t(ASSISTANT_NAME)}</h2>
        <p>
          <span className={styles.statusDot} data-busy={streaming} />
          {streaming ? t('печатает…') : t('ИИ-помощница · Google Gemini')}
        </p>
      </div>
      <div className={styles.headerActions}>
        {canClear && (
          <button type="button" className={styles.iconButton} onClick={onClear} aria-label={t('Начать новый чат')} title={t('Новый чат')}>
            <Icon name="plus" size={18} />
          </button>
        )}
        <button
          type="button"
          className={`${styles.iconButton} ${styles.desktopOnly}`}
          onClick={onToggleExpand}
          aria-label={expanded ? t('Свернуть окно') : t('Развернуть окно')}
          title={expanded ? t('Свернуть') : t('Развернуть')}
        >
          <Icon name={expanded ? 'shrink' : 'expand'} size={17} />
        </button>
        <button type="button" className={styles.iconButton} onClick={onClose} aria-label={t('Закрыть чат')} title={t('Закрыть')}>
          <Icon name="close" size={18} />
        </button>
      </div>
    </header>
  )
}

export default ChatHeader
