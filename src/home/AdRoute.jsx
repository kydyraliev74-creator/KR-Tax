import Icon from '../assets/components/svg/Icons.jsx'
import { t } from '../shared/i18n/i18n.js'
import { placeName } from '../shared/i18n/places.js'

// Маршрут на карточке: «Откуда» ● - - 🚕 - - ○ «Куда». Машинка проезжает по линии при наведении.
function AdRoute({ from, to }) {
  return (
    <div className="route">
      <div className="route-point">
        <small>{t('Откуда')}</small>
        <strong>{placeName(from)}</strong>
      </div>
      <div className="route-line" aria-hidden="true">
        <span className="route-dot start-dot" />
        <span className="route-track"><span className="route-car"><Icon name="car" size={16} /></span></span>
        <span className="route-dot end-dot" />
      </div>
      <div className="route-point end">
        <small>{t('Куда')}</small>
        <strong>{placeName(to)}</strong>
      </div>
    </div>
  )
}

export default AdRoute
