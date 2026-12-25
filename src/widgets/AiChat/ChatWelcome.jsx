import Icon from '../../assets/components/svg/Icons.jsx'
import AiOrb from './AiOrb.jsx'
import { ASSISTANT_NAME } from './prompt.js'
import styles from './AiChat.module.scss'
import { t } from '../../shared/i18n/i18n.js'

const SUGGESTIONS = [
  { icon: 'car', text: 'Найди мне поездку на завтра в Ош' },
  { icon: 'globe', text: 'Какая погода на перевале Тоо-Ашуу?' },
  { icon: 'chat', text: 'Напиши вежливое сообщение водителю' },
  { icon: 'route', text: 'Спланируй 3 дня на Иссык-Куле' },
  { icon: 'sparkle', text: 'Как пользоваться этим сайтом?' },
  { icon: 'bolt', text: 'Переведи «Сколько стоит поездка?» на кыргызский' },
]

function greeting() {
  const hour = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Bishkek' }))
  if (hour < 5) return t('Доброй ночи')
  if (hour < 12) return t('Доброе утро')
  if (hour < 18) return t('Добрый день')
  return t('Добрый вечер')
}

// Первый экран чата: согласие с условиями (один раз), приветствие и подсказки.
function ChatWelcome({ user, consent, onConsent, onPick }) {
  const firstName = String(user?.name || '').trim().split(/\s+/)[0]

  if (!consent) {
    return (
      <div className={styles.welcome}>
        <AiOrb size={84} />
        <h3>{t('Знакомьтесь, я {name}', { name: t(ASSISTANT_NAME) })}</h3>
        <p>{t('ИИ-помощница KR Taxi на базе Google Gemini. Помогу найти поездку, спланировать путь — или просто поболтаю.')}</p>
        <ul className={styles.terms}>
          <li><Icon name="sparkle" size={16} />{t('Я искусственный интеллект и иногда ошибаюсь — проверяйте важное.')}</li>
          <li><Icon name="shield" size={16} />{t('Не присылайте пароли, коды из SMS, паспортные и банковские данные.')}</li>
          <li><Icon name="globe" size={16} />{t('Сообщения обрабатывает Google Gemini. История хранится только на этом устройстве.')}</li>
        </ul>
        <button type="button" className={styles.primary} onClick={onConsent}>
          {t('Понятно, начнём')} <Icon name="arrowRight" size={17} />
        </button>
      </div>
    )
  }

  return (
    <div className={styles.welcome}>
      <AiOrb size={84} />
      <h3>{greeting()}{firstName ? `, ${firstName}` : ''}!</h3>
      <p>{t('Я {name}. Спрашивайте что угодно — о поездках, дорогах, погоде или о жизни. Можно прислать фото или сказать голосом.', { name: t(ASSISTANT_NAME) })}</p>
      <div className={styles.suggestions}>
        {SUGGESTIONS.map((item, index) => (
          <button type="button" key={item.text} style={{ '--i': index }} onClick={() => onPick(t(item.text))}>
            <Icon name={item.icon} size={17} />
            <span>{t(item.text)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default ChatWelcome
