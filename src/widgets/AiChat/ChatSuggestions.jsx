import Icon from '../../assets/components/svg/Icons.jsx'
import { t } from '../../shared/i18n/i18n.js'
import styles from './AiChat.module.scss'

// Кнопки-подсказки под последним ответом: нажал — вопрос отправился.
function ChatSuggestions({ items, onPick }) {
  if (!items.length) return null
  return (
    <div className={styles.followUps} role="group" aria-label={t('Подсказки для ответа')}>
      {items.map((item, index) => (
        <button type="button" key={item} style={{ '--i': index }} onClick={() => onPick(item)}>
          <Icon name="sparkle" size={13} />
          {item}
        </button>
      ))}
    </div>
  )
}

export default ChatSuggestions
