import Icon from '../../../assets/components/svg/Icons.jsx'
import { Card, EmptyRow } from '../ui.jsx'
import styles from '../admin.module.scss'

// Таблица «Популярные маршруты»: маршрут, объявлений всего, предстоящих, мест и полоса доли.
function RoutesTable({ routes, totalAds }) {
  const top = routes[0]?.count || 1
  return (
    <Card
      title="Популярные маршруты"
      subtitle={<><Icon name="check" size={15} /> {totalAds} объявлений за всё время</>}
      className={styles.routesCard}
    >
      {routes.length ? (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Маршрут</th>
                <th>Всего</th>
                <th>Предстоящие</th>
                <th>Мест</th>
                <th className={styles.shareColumn}>Доля</th>
              </tr>
            </thead>
            <tbody>
              {routes.map((route) => {
                const share = Math.round((route.count / Math.max(1, totalAds)) * 100)
                return (
                  <tr key={route.route}>
                    <td>
                      <span className={styles.routeCell}>
                        <span className={styles.routeIcon}><Icon name="route" size={15} /></span>
                        {route.route}
                      </span>
                    </td>
                    <td><b>{route.count}</b></td>
                    <td>{route.upcoming}</td>
                    <td>{route.seats}</td>
                    <td className={styles.shareColumn}>
                      <span className={styles.share}>
                        <small>{share}%</small>
                        <i><b style={{ width: `${Math.max(4, (route.count / top) * 100)}%` }} /></i>
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : <EmptyRow>Объявлений пока нет.</EmptyRow>}
    </Card>
  )
}

export default RoutesTable
