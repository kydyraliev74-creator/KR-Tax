import Icon from '../../assets/components/svg/Icons.jsx'
import styles from './AiChat.module.scss'
import { t } from '../../shared/i18n/i18n.js'

function hostOf(uri) {
  try {
    return new URL(uri).hostname.replace(/^www\./, '')
  } catch {
    return t('источник')
  }
}

// Источники из поиска Google под ответом + обязательный блок «Подсказки Google Поиска»
// (по правилам Google он показывается в отдельном безопасном окошке-iframe).
function ChatSources({ sources = [], searchHtml }) {
  if (!sources.length && !searchHtml) return null
  return (
    <div className={styles.sources}>
      {sources.length > 0 && (
        <div className={styles.sourceList}>
          <span className={styles.sourceLabel}><Icon name="globe" size={13} />{t('Источники')}</span>
          {sources.map((source) => (
            <a key={source.uri} href={source.uri} target="_blank" rel="noopener noreferrer nofollow" title={source.title}>
              {source.title && source.title !== source.uri ? source.title : hostOf(source.uri)}
            </a>
          ))}
        </div>
      )}
      {searchHtml && (
        <iframe
          className={styles.searchChips}
          title={t('Подсказки Google Поиска')}
          sandbox="allow-popups allow-popups-to-escape-sandbox"
          srcDoc={`<base target="_blank">${searchHtml}`}
        />
      )}
    </div>
  )
}

export default ChatSources
