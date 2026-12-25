import Icon from '../assets/components/svg/Icons.jsx'
import { plural } from '../shared/text.js'
import { t } from '../shared/i18n/i18n.js'

// Заголовок над списком: название, количество и выбранный маршрут (с кнопкой «сбросить»).
function ResultsHeader({ title, subtitle, count, destinationLabel, onClearDestination, search, onClearSearch }) {
  return (
    <section className="results-header">
      <div>
        <h2>{title}</h2>
        <p aria-live="polite">{subtitle || `${count} ${plural(count, 'поездка', 'поездки', 'поездок')}`}</p>
      </div>
      <div className="results-filters">
        {destinationLabel && (
          <button type="button" className="filter-chip" onClick={onClearDestination} aria-label={t('Сбросить маршрут {place}', { place: destinationLabel })}>
            <Icon name="pin" size={15} />{destinationLabel}<Icon name="close" size={14} />
          </button>
        )}
        {search.trim() && (
          <button type="button" className="filter-chip" onClick={onClearSearch} aria-label={t('Сбросить поиск {text}', { text: search })}>
            <Icon name="search" size={15} />{search.trim()}<Icon name="close" size={14} />
          </button>
        )}
      </div>
    </section>
  )
}

export default ResultsHeader
