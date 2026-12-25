import Icon from '../../assets/components/svg/Icons.jsx'
import styles from './admin.module.scss'

// Карточка с графиком: заголовок, подпись, сам график и строка «🕒 …» внизу.
function ChartCard({ title, subtitle, footer, children }) {
  return (
    <section className={styles.chartCard}>
      <h2 className={styles.cardTitle}>{title}</h2>
      {subtitle && <p className={styles.cardSubtitle}>{subtitle}</p>}
      <div className={styles.chartBox}>{children}</div>
      {footer && <p className={styles.chartFooter}><Icon name="clock" size={14} />{footer}</p>}
    </section>
  )
}

export default ChartCard
