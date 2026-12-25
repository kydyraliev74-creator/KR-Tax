import { placeName } from '../../shared/i18n/places.js'

// Одна строка истории: маршрут, дата/время/цена, статус (бейдж справа) и подробности.
function HistoryCard({ from, to, date, time, price, badge, actions, children }) {
  return (
    <article className="history-card">
      <div className="history-card-head">
        <strong>{placeName(from)} → {placeName(to)}</strong>
        {badge}
      </div>
      <span>{date} · {time} · {price}</span>
      <small>{children}</small>
      {actions && <div className="history-card-actions">{actions}</div>}
    </article>
  )
}

export default HistoryCard
