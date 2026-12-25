import { TRIP_LINE } from './chatTokens.js'
import styles from './AiChat.module.scss'

// Простой и безопасный рендер Markdown из ответов ИИ: строим React-элементы,
// HTML из текста никогда не вставляется (защита от XSS).

function safeUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|\*[^*\s][^*]*\*|https?:\/\/[^\s)]+)/g

function renderInline(text, keyPrefix) {
  return text.split(INLINE).filter(Boolean).map((part, index) => {
    const key = `${keyPrefix}-${index}`
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={key}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`')) return <code key={key} className={styles.inlineCode}>{part.slice(1, -1)}</code>
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)
    if (link) {
      const href = safeUrl(link[2])
      return href ? <a key={key} href={href} target="_blank" rel="noopener noreferrer nofollow">{link[1]}</a> : link[1]
    }
    if (/^https?:\/\//.test(part)) {
      const href = safeUrl(part)
      return href ? <a key={key} href={href} target="_blank" rel="noopener noreferrer nofollow">{part}</a> : part
    }
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) return <em key={key}>{part.slice(1, -1)}</em>
    return part
  })
}

// renderTrip(id) — карточка поездки для строки [[trip:ID]] (или null, если такой поездки нет).
function Markdown({ text, renderTrip }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index]

    const trip = line.match(TRIP_LINE)
    if (trip) {
      const card = renderTrip?.(trip[1])
      if (card) blocks.push(<div key={blocks.length} className={styles.tripSlot}>{card}</div>)
      index += 1
      continue
    }

    if (line.trim().startsWith('```')) {
      const code = []
      index += 1
      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        code.push(lines[index])
        index += 1
      }
      index += 1
      blocks.push(<pre key={blocks.length} className={styles.codeBlock}><code>{code.join('\n')}</code></pre>)
      continue
    }

    const heading = line.match(/^#{1,4}\s+(.*)$/)
    if (heading) {
      blocks.push(<p key={blocks.length} className={styles.mdHeading}>{renderInline(heading[1], blocks.length)}</p>)
      index += 1
      continue
    }

    if (/^\s*([-*•]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line)
      const items = []
      while (index < lines.length && /^\s*([-*•]|\d+[.)])\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*([-*•]|\d+[.)])\s+/, ''))
        index += 1
      }
      const List = ordered ? 'ol' : 'ul'
      blocks.push(
        <List key={blocks.length} className={styles.mdList}>
          {items.map((item, itemIndex) => <li key={itemIndex}>{renderInline(item, `${blocks.length}-${itemIndex}`)}</li>)}
        </List>,
      )
      continue
    }

    if (!line.trim()) {
      index += 1
      continue
    }

    const paragraph = []
    while (index < lines.length && lines[index].trim() && !TRIP_LINE.test(lines[index]) && !/^\s*([-*•]|\d+[.)])\s+/.test(lines[index]) && !lines[index].trim().startsWith('```') && !/^#{1,4}\s/.test(lines[index])) {
      paragraph.push(lines[index])
      index += 1
    }
    blocks.push(
      <p key={blocks.length}>
        {paragraph.map((part, partIndex) => (
          <span key={partIndex}>{partIndex > 0 && <br />}{renderInline(part, `${blocks.length}-${partIndex}`)}</span>
        ))}
      </p>,
    )
  }

  return <div className={styles.markdown}>{blocks}</div>
}

export default Markdown
