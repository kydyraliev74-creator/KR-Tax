import BarChart from '../charts/BarChart.jsx'
import LineChart from '../charts/LineChart.jsx'
import ChartCard from '../ChartCard.jsx'
import StatCard from '../StatCard.jsx'
import EventsTimeline from './EventsTimeline.jsx'
import RoutesTable from './RoutesTable.jsx'
import TopDrivers from './TopDrivers.jsx'
import styles from '../admin.module.scss'

const signed = (value) => (value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '0')

// Сравнение недели с прошлой: «+25%», а если на прошлой неделе было 0 — «+3».
function weekTrend(current, previous) {
  if (!previous) return { trend: current, trendLabel: signed(current), note: ' за 7 дней' }
  const percent = Math.round(((current - previous) / previous) * 100)
  return { trend: percent, trendLabel: `${signed(percent)}%`, note: ' чем на прошлой неделе' }
}

// Раздел «Обзор»: 4 показателя, 3 графика, маршруты, события, расписание и водители.
function OverviewSection({ stats }) {
  const { summary } = stats
  const todayDiff = summary.todayAds - summary.yesterdayAds

  return (
    <div className={styles.overview}>
      <div className={styles.stats}>
        <StatCard
          index={0}
          label="Поездок сегодня"
          value={summary.todayAds}
          icon="today"
          trend={todayDiff}
          trendLabel={signed(todayDiff)}
          note=" чем вчера"
        />
        <StatCard
          index={1}
          label="Пользователи"
          value={summary.users}
          icon="users"
          {...weekTrend(summary.newUsers, summary.prevNewUsers)}
        />
        <StatCard
          index={2}
          label="Активные объявления"
          value={summary.upcomingAds}
          icon="car"
          note={`${summary.seats} свободных мест · ${summary.drivers} водителей`}
        />
        <StatCard
          index={3}
          label="Запросы на поездки"
          value={summary.trips}
          icon="route"
          {...weekTrend(summary.newTrips, summary.prevNewTrips)}
        />
      </div>

      <div className={styles.chartsRow}>
        <ChartCard title="Объявления по дням недели" subtitle="Когда водители чаще всего едут" footer="по всем объявлениям">
          <BarChart data={stats.byWeekday} label="Количество объявлений по дням недели" />
        </ChartCard>
        <ChartCard title="Запросы на поездки" subtitle={`${signed(summary.newTrips)} за последние 7 дней`} footer="обновляется в реальном времени">
          <LineChart data={stats.tripsByMonth} label="Запросы на поездки по месяцам" />
        </ChartCard>
        <ChartCard title="Новые пользователи" subtitle={`${summary.clients} клиентов · ${summary.drivers} водителей`} footer="по дате регистрации">
          <LineChart data={stats.usersByMonth} label="Регистрации пользователей по месяцам" tone="accent" />
        </ChartCard>
      </div>

      <div className={styles.wideRow}>
        <RoutesTable routes={stats.topRoutes} totalAds={summary.ads} />
        <EventsTimeline events={stats.events} newThisWeek={summary.newUsers + summary.newTrips} />
      </div>

      <div className={styles.wideRow}>
        <ChartCard title="Расписание отправлений" subtitle="Сколько поездок начинается в каждый час" footer="по времени в объявлениях">
          <BarChart data={stats.byHour} label="Объявления по часу отправления" labelEvery={3} />
        </ChartCard>
        <TopDrivers drivers={stats.topDrivers} />
      </div>
    </div>
  )
}

export default OverviewSection
