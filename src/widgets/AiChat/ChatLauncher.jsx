import { useEffect, useState } from 'react'
import Icon from '../../assets/components/svg/Icons.jsx'
import AiOrb from './AiOrb.jsx'
import { ASSISTANT_NAME } from './prompt.js'
import styles from './AiChat.module.scss'
import { t } from '../../shared/i18n/i18n.js'

const HINT_KEY = 'krtaxi-ai-hint-seen'
const HINT_MS = 7000

function hintSeen() {
  try {
    return localStorage.getItem(HINT_KEY) === 'yes'
  } catch {
    return true
  }
}

function rememberHint() {
  try {
    localStorage.setItem(HINT_KEY, 'yes')
  } catch {
    // не страшно — подсказка просто покажется ещё раз
  }
}

// Плавающая кнопка чата — цветок Айданы со значком «ИИ».
// Слева — короткая подпись «ИИ-помощник»: при первом визите показывается сама на несколько секунд,
// дальше — при наведении мышкой. При наведении цветок плавно поворачивается.
function ChatLauncher({ onOpen, raised }) {
  const [introHint, setIntroHint] = useState(() => !hintSeen())

  useEffect(() => {
    if (!introHint) return undefined
    const timer = setTimeout(() => {
      setIntroHint(false)
      rememberHint()
    }, HINT_MS)
    return () => clearTimeout(timer)
  }, [introHint])

  return (
    <button
      type="button"
      className={styles.launcher}
      data-raised={raised}
      data-hint={introHint}
      onClick={() => {
        rememberHint()
        onOpen()
      }}
      aria-label={t('Открыть чат с ИИ-помощницей {name}', { name: t(ASSISTANT_NAME) })}
    >
      <AiOrb size={64} />
      <span className={styles.aiBadge} aria-hidden="true">
        <Icon name="sparkle" size={10} strokeWidth={2.2} />{t('ИИ')}
      </span>
      <span className={styles.launcherHint} aria-hidden="true">{t('ИИ-помощник')}</span>
    </button>
  )
}

export default ChatLauncher
