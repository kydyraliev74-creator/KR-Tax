import Icon from '../../assets/components/svg/Icons.jsx'
import { cx } from './adminUtils.js'
import styles from './admin.module.scss'

// Мелкие общие детали админ-панели: бейдж, карточка, панель фильтров, переключатель, пустой список.

const BADGE = {
  green: styles.badgeGreen,
  blue: styles.badgeBlue,
  yellow: styles.badgeYellow,
  red: styles.badgeRed,
  muted: styles.badgeMuted,
}

export function Badge({ tone = 'green', children }) {
  return <em className={cx(styles.badge, BADGE[tone])}>{children}</em>
}

// Белая карточка с заголовком, подписью и кнопками справа.
export function Card({ title, subtitle, count, actions, className, children }) {
  return (
    <section className={cx(styles.card, className)}>
      {(title || actions) && (
        <header className={styles.cardHeader}>
          <div>
            {title && <h2 className={styles.cardTitle}>{title}{count !== undefined && <span className={styles.cardCount}>{count}</span>}</h2>}
            {subtitle && <p className={styles.cardSubtitle}>{subtitle}</p>}
          </div>
          {actions && <div className={styles.cardActions}>{actions}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

// Фильтры над списком и кнопка «Экспорт CSV».
export function Toolbar({ children, onExport }) {
  return (
    <div className={styles.toolbar}>
      {children}
      {onExport && (
        <button type="button" className={cx(styles.ghostButton, styles.exportButton)} onClick={onExport}>
          <Icon name="share" size={15} />Экспорт CSV
        </button>
      )}
    </div>
  )
}

export function Segmented({ value, onChange, options, label }) {
  return (
    <div className={styles.segmented} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={cx(styles.segment, value === option.value && styles.segmentActive)}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {option.count !== undefined && <span className={styles.segmentCount}>{option.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function EmptyRow({ children }) {
  return <p className={styles.empty}>{children}</p>
}

// Круглое фото или первая буква имени.
export function Avatar({ photo, name, size = 'md' }) {
  return photo
    ? <img className={cx(styles.avatar, styles[`avatar_${size}`])} src={photo} alt="" loading="lazy" />
    : <span className={cx(styles.avatar, styles[`avatar_${size}`])}>{String(name || '?').slice(0, 1).toUpperCase()}</span>
}

// Строка списка: картинка слева, текст, кнопки справа.
export function Row({ media, title, children, actions }) {
  return (
    <article className={styles.row}>
      {media}
      <div className={styles.rowMain}>
        <strong>{title}</strong>
        {children}
      </div>
      {actions && <div className={styles.rowActions}>{actions}</div>}
    </article>
  )
}
