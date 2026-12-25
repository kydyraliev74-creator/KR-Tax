import Icon from '../../assets/components/svg/Icons.jsx'
import CountUp from '../../shared/ui/CountUp.jsx'
import { cx } from './adminUtils.js'
import styles from './admin.module.scss'

// Карточка-показатель: название, большая цифра, тёмная плитка с иконкой
// и строка сравнения снизу («+3 чем вчера» — зелёным, «−2» — красным).
// trend: число (знак задаёт цвет) или null, trendLabel — как его показать, note — текст после.
function StatCard({ label, value, icon, trend = null, trendLabel, note, index = 0 }) {
  const tone = trend === null || trend === 0 ? 'neutral' : trend > 0 ? 'up' : 'down'
  return (
    <article className={styles.stat} style={{ '--i': index }}>
      <div className={styles.statTop}>
        <div>
          <span className={styles.statLabel}>{label}</span>
          <strong className={styles.statValue}>{typeof value === 'number' ? <CountUp value={value} duration={900} /> : value}</strong>
        </div>
        <span className={styles.statIcon}><Icon name={icon} size={20} /></span>
      </div>
      <p className={styles.statFoot}>
        {trendLabel && <b className={cx(styles.trend, styles[`trend_${tone}`])}>{trendLabel}</b>}
        {note}
      </p>
    </article>
  )
}

export default StatCard
