import Icon from '../assets/components/svg/Icons.jsx'
import { t } from '../shared/i18n/i18n.js'

// Строка поиска: город, село или марка машины + кнопка карты «Куда ехать?».
function SearchBox({ search, onSearchChange, onOpenMap, compact = false }) {
  return (
    <div className={compact ? 'search-box compact' : 'search-box'} role="search">
      <Icon name="search" size={20} className="search-box-icon" />
      <input
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder={t('Город, село или марка машины')}
        aria-label={t('Поиск поездок')}
        enterKeyHint="search"
      />
      {search && (
        <button type="button" className="search-clear" onClick={() => onSearchChange('')} aria-label={t('Очистить поиск')}>
          <Icon name="close" size={16} />
        </button>
      )}
      {onOpenMap && (
        <button type="button" className="search-map" onClick={onOpenMap}>
          <Icon name="map" size={18} />
          <span>{t('На карте')}</span>
        </button>
      )}
    </div>
  )
}

export default SearchBox
