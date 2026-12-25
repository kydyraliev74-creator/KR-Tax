import Icon from '../../../assets/components/svg/Icons.jsx'
import { cx, timeAgo } from '../adminUtils.js'
import { Card, EmptyRow } from '../ui.jsx'
import styles from '../admin.module.scss'

// Лента «Последние события»: вертикальная линия с цветными значками.
function EventsTimeline({ events, newThisWeek }) {
  return (
    <Card
      title="Последние события"
      subtitle={<><Icon name="arrowUp" size={15} /> {newThisWeek} новых за 7 дней</>}
      className={styles.eventsCard}
    >
      {events.length ? (
        <ol className={styles.timeline}>
          {events.map((event) => (
            <li key={event.id}>
              <span className={cx(styles.timelineIcon, styles[`tone_${event.tone}`])}><Icon name={event.icon} size={14} /></span>
              <div>
                <strong>{event.title}</strong>
                <small>{timeAgo(event.at)}</small>
              </div>
            </li>
          ))}
        </ol>
      ) : <EmptyRow>Событий пока нет.</EmptyRow>}
    </Card>
  )
}

export default EventsTimeline
