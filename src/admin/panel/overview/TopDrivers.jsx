import { Avatar, Card, EmptyRow } from '../ui.jsx'
import styles from '../admin.module.scss'

// «Самые активные водители»: аватар, имя, число объявлений и полоса.
function TopDrivers({ drivers }) {
  const top = drivers[0]?.count || 1
  return (
    <Card title="Самые активные водители" subtitle="По числу объявлений" className={styles.driversCard}>
      {drivers.length ? (
        <ol className={styles.leaders}>
          {drivers.map((driver, index) => (
            <li key={driver.key}>
              <span className={styles.leaderPlace}>{index + 1}</span>
              <Avatar photo={driver.photo} name={driver.name} size="sm" />
              <span className={styles.leaderName}>
                {driver.name}
                <i><b style={{ width: `${(driver.count / top) * 100}%` }} /></i>
              </span>
              <b className={styles.leaderCount}>{driver.count}</b>
            </li>
          ))}
        </ol>
      ) : <EmptyRow>Объявлений пока нет.</EmptyRow>}
    </Card>
  )
}

export default TopDrivers
