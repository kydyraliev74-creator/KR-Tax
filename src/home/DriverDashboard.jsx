import Icon from '../assets/components/svg/Icons.jsx'
import DriverStat from './DriverStat.jsx'
import { t } from '../shared/i18n/i18n.js'

const FILTERS = [
  { value: 'all', label: 'Все объявления', stat: 'total', icon: 'car' },
  { value: 'upcoming', label: 'Предстоящие', stat: 'upcoming', icon: 'calendar' },
  { value: 'completed', label: 'Завершённые', stat: 'completed', icon: 'check' },
]

// Панель водителя на вкладке «Мои поездки»: сводка-фильтры и кнопка «Добавить поездку».
function DriverDashboard({ stats, filter, onFilterChange, onAdd }) {
  return (
    <section className="driver-dashboard" aria-labelledby="driver-dashboard-title">
      <div className="driver-dashboard-header">
        <div>
          <p className="eyebrow">{t('Кабинет водителя')}</p>
          <h1 id="driver-dashboard-title">{t('Мои поездки')}</h1>
          <p className="driver-dashboard-lead">{t('Публикуйте рейсы, следите за местами и редактируйте объявления в одном месте.')}</p>
        </div>
        <button type="button" className="primary-button" onClick={onAdd}>
          <Icon name="plus" size={18} strokeWidth={2.4} />{t('Добавить поездку')}
        </button>
      </div>
      <div className="driver-dashboard-stats" aria-label={t('Сводка объявлений')}>
        {FILTERS.map((item) => (
          <DriverStat
            key={item.value}
            icon={item.icon}
            label={t(item.label)}
            value={stats[item.stat]}
            selected={filter === item.value}
            onClick={() => onFilterChange(item.value)}
          />
        ))}
        <DriverStat icon="seat" label={t('Мест в предстоящих')} value={stats.availableSeats} />
      </div>
      <p className="driver-booking-notice">
        <Icon name="chat" size={18} />
        <span>{t('Пассажиры пишут вам в WhatsApp или Telegram со страницы поездки — проверяйте сообщения в мессенджере.')}</span>
      </p>
    </section>
  )
}

export default DriverDashboard
