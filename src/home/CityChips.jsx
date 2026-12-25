import { t } from '../shared/i18n/i18n.js'
import { placeName } from '../shared/i18n/places.js'
const CITIES = ['Бишкек', 'Ош', 'Каракол', 'Джалал-Абад', 'Нарын', 'Талас', 'Баткен', 'Чолпон-Ата']

// Быстрый выбор популярных городов: нажали — поиск заполнился.
function CityChips({ search, onSearchChange }) {
  const current = search.trim().toLowerCase()
  return (
    <div className="city-chips" role="group" aria-label={t('Популярные направления')}>
      {CITIES.map((city, index) => {
        // В английской версии город пишется латиницей — поиск понимает оба варианта.
        const label = placeName(city)
        const active = current === city.toLowerCase() || current === label.toLowerCase()
        return (
          <button
            type="button"
            key={city}
            className={active ? 'city-chip active' : 'city-chip'}
            style={{ '--i': index }}
            aria-pressed={active}
            onClick={() => onSearchChange(active ? '' : label)}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

export default CityChips
