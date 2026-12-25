import Icon from '../assets/components/svg/Icons.jsx'
import CountUp from '../shared/ui/CountUp.jsx'

// Плитка-цифра в панели водителя. С onClick — кнопка-фильтр, без него — просто сводка.
function DriverStat({ icon, label, value, selected = false, onClick }) {
  const content = (
    <>
      <span className="driver-stat-icon"><Icon name={icon} size={18} /></span>
      <strong><CountUp value={value} duration={700} /></strong>
      <span>{label}</span>
    </>
  )
  if (!onClick) return <div className="driver-stat summary">{content}</div>
  return (
    <button type="button" className={selected ? 'driver-stat selected' : 'driver-stat'} aria-pressed={selected} onClick={onClick}>
      {content}
    </button>
  )
}

export default DriverStat
