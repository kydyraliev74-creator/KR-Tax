import { useEffect } from 'react'
import Icon from '../assets/components/svg/Icons.jsx'
import { t } from '../shared/i18n/i18n.js'

// Пока в поле есть фокус (на телефоне открыта клавиатура), страница не должна становиться короче:
// иначе при каждой букве список сжимается, браузер «подтягивает» прокрутку и экран плывёт.
// Держим высоту страницы не меньше той, что была; после ухода из поля — отпускаем.
function holdPageHeight() {
  const body = document.body
  const height = document.documentElement.scrollHeight
  if (height > (parseFloat(body.style.minHeight) || 0)) body.style.minHeight = `${height}px`
}

function releasePageHeight() {
  document.body.style.minHeight = ''
}

// Строка поиска: город, село или марка машины + кнопка карты «Куда ехать?».
function SearchBox({ search, onSearchChange, onOpenMap, compact = false }) {
  useEffect(() => releasePageHeight, [])

  function change(value) {
    if (document.activeElement?.tagName === 'INPUT') holdPageHeight()
    onSearchChange(value)
  }

  return (
    <div className={compact ? 'search-box compact' : 'search-box'} role="search">
      <Icon name="search" size={20} className="search-box-icon" />
      <input
        value={search}
        onChange={(event) => change(event.target.value)}
        onFocus={holdPageHeight}
        onBlur={releasePageHeight}
        placeholder={t('Город, село или марка машины')}
        aria-label={t('Поиск поездок')}
        enterKeyHint="search"
      />
      {search && (
        <button
          type="button"
          className="search-clear"
          // Крестик не забирает фокус у поля — клавиатура на телефоне не прячется и не открывается заново.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => change('')} aria-label={t('Очистить поиск')}>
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
