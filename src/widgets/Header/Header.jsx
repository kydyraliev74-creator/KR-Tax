import { useState } from 'react'
import taxiEmblem from '../../assets/components/svg/taxi-emblem.svg'

function Header({
  activeTab,
  onTabChange,
  locations,
  selectedOblast,
  selectedDistrict,
  selectedSettlement,
  onOblastChange,
  onDistrictChange,
  onSettlementChange,
  onClearDestination,
  theme,
  onThemeToggle,
  role,
  fontSize,
  onFontSizeToggle,
  user,
  onAccountClick,
}) {
  const [destinationOpen, setDestinationOpen] = useState(false)
  const [themeSpin, setThemeSpin] = useState('')
  const [fontSizeMotion, setFontSizeMotion] = useState(false)
  const isKnownOblast = Object.prototype.hasOwnProperty.call(locations, selectedOblast)
  const districts = isKnownOblast ? Object.keys(locations[selectedOblast]) : []
  const settlements = isKnownOblast && selectedDistrict && selectedDistrict !== '__other__'
    ? locations[selectedOblast][selectedDistrict]
    : []
  const isKnownDistrict = districts.includes(selectedDistrict)
  const isKnownSettlement = settlements.includes(selectedSettlement)
  const oblastSelectValue = isKnownOblast || !selectedOblast ? selectedOblast : '__other__'
  const districtSelectValue = isKnownDistrict || !selectedDistrict ? selectedDistrict : '__other__'
  const settlementSelectValue = isKnownSettlement || !selectedSettlement ? selectedSettlement : '__other__'

  function handleThemeToggle() {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setThemeSpin(theme === 'dark' ? 'spin-counterclockwise' : 'spin-clockwise')
    }
    onThemeToggle()
  }

  function handleFontSizeToggle() {
    setFontSizeMotion(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    onFontSizeToggle()
  }

  return (
    <header className="header">
      <button type="button" className="brand" onClick={() => onTabChange('Сегодня')} aria-label="На главную">
        <img className="brand-mark" src={taxiEmblem} alt="" />
        <span>KR Taxi</span>
      </button>

      <nav className="nav-tabs" aria-label="Основная навигация">
        {[
          ...(role === 'driver' ? ['Мои Обьявления'] : []),
          'Сегодня',
          'По дате',
          ...(role === 'admin' ? ['Админ-панель'] : []),
          ...(user ? ['История поездок', 'Профиль'] : []),
        ].map((tab) => (
          <button
            type="button"
            key={tab}
            className={activeTab === tab ? 'nav-tab active' : 'nav-tab'}
            onClick={() => {
              setDestinationOpen(false)
              onTabChange(tab)
            }}
          >
            {tab}
          </button>
        ))}
        <button
          type="button"
          className={activeTab === 'Куда Ехать?' ? 'nav-tab active' : 'nav-tab'}
          onClick={() => {
            onTabChange('Куда Ехать?')
            setDestinationOpen((open) => !open)
          }}
          aria-expanded={destinationOpen}
        >
          Куда Ехать? <span className="chevron">⌄</span>
        </button>
      </nav>

      <button
        type="button"
        className={fontSizeMotion ? 'font-size-toggle font-size-pulse' : 'font-size-toggle'}
        onClick={handleFontSizeToggle}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) setFontSizeMotion(false)
        }}
        aria-label={`Размер текста: ${fontSize === 'large' ? 'большой' : fontSize === 'small' ? 'маленький' : 'средний'}`}
        title="Изменить размер текста"
      >
        <span aria-hidden="true">A</span>
        <small>{fontSize === 'large' ? 'Б' : fontSize === 'small' ? 'М' : 'С'}</small>
      </button>
      <button type="button" className="account-button" onClick={onAccountClick}>
        {user ? user.name : 'Войти'}
      </button>
      <button
        type="button"
        className={themeSpin ? `theme-toggle ${themeSpin}` : 'theme-toggle'}
        onClick={handleThemeToggle}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) setThemeSpin('')
        }}
        aria-label={theme === 'dark' ? 'Включить дневную тему' : 'Включить тёмную тему'}
        title={theme === 'dark' ? 'Дневная тема' : 'Тёмная тема'}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          {theme === 'dark' ? (
            <path d="M12 3v1.5m0 15V21m9-9h-1.5m-15 0H3m15.36-6.36-1.06 1.06M6.7 17.3l-1.06 1.06m12.72 0-1.06-1.06M6.7 6.7 5.64 5.64M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z" />
          ) : (
            <path d="M20.2 15.1A8.3 8.3 0 0 1 8.9 3.8 8.6 8.6 0 1 0 20.2 15.1Z" />
          )}
        </svg>
      </button>

      {destinationOpen && (
        <div className="destination-menu">
          <div className="destination-heading">
            <div><small>Выберите маршрут</small><strong>Куда ехать</strong></div>
            <button type="button" onClick={onClearDestination}>Сбросить</button>
          </div>
          <label>
            Область
            <select value={oblastSelectValue} onChange={(event) => onOblastChange(event.target.value)}>
              <option value="">Все 7 областей</option>
              {Object.keys(locations).map((oblast) => <option key={oblast} value={oblast}>{oblast}</option>)}
              <option value="__other__">Другое…</option>
            </select>
          </label>
          {(selectedOblast === '__other__' || (selectedOblast && !isKnownOblast)) && (
            <label>
              Своя область
              <input value={selectedOblast === '__other__' ? '' : selectedOblast} onChange={(event) => onOblastChange(event.target.value)} placeholder="Введите область" />
            </label>
          )}
          {selectedOblast && selectedOblast !== '__other__' && (
            <label>
              Район
              <select value={districtSelectValue} onChange={(event) => onDistrictChange(event.target.value)}>
                <option value="">Все районы</option>
                {districts.map((district) => <option key={district} value={district}>{district}</option>)}
                <option value="__other__">Другое…</option>
              </select>
            </label>
          )}
          {(selectedDistrict === '__other__' || (selectedDistrict && !isKnownDistrict)) && (
            <label>
              Свой район
              <input value={selectedDistrict === '__other__' ? '' : selectedDistrict} onChange={(event) => onDistrictChange(event.target.value)} placeholder="Введите район" />
            </label>
          )}
          {selectedDistrict && selectedDistrict !== '__other__' && (
            <label>
              Город / село
              <select value={settlementSelectValue} onChange={(event) => onSettlementChange(event.target.value)}>
                <option value="">Все населённые пункты</option>
                {settlements.map((settlement) => <option key={settlement} value={settlement}>{settlement}</option>)}
                <option value="__other__">Другое…</option>
              </select>
            </label>
          )}
          {(selectedSettlement === '__other__' || (selectedSettlement && !isKnownSettlement)) && (
            <label>
              Свой город / село
              <input value={selectedSettlement === '__other__' ? '' : selectedSettlement} onChange={(event) => onSettlementChange(event.target.value)} placeholder="Введите населённый пункт" />
            </label>
          )}
        </div>
      )}
    </header>
  )
}

export default Header
