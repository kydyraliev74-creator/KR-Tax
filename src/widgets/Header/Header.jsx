import { useEffect, useRef, useState } from 'react'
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
  user,
  onAccountClick,
}) {
  const [destinationOpen, setDestinationOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const settingsRef = useRef(null)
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

  useEffect(() => {
    function handleOutsideClick(event) {
      if (!settingsRef.current?.contains(event.target)) setSettingsOpen(false)
    }

    function handleEscape(event) {
      if (event.key === 'Escape') setSettingsOpen(false)
    }

    document.addEventListener('pointerdown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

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
          ...(user ? ['История поездок'] : []),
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
          Куда Ехать? <span className="chevron" aria-hidden="true"><svg viewBox="0 0 10 10"><path d="M2 3.5 5 6.5 8 3.5" /></svg></span>
        </button>
      </nav>

      <div className="settings-wrap" ref={settingsRef}>
        <button
          type="button"
          className="settings-toggle"
          onClick={() => setSettingsOpen((open) => !open)}
          aria-label="Настройки"
          aria-expanded={settingsOpen}
          aria-controls="settings-menu"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        {settingsOpen && (
          <section className="settings-menu" id="settings-menu" aria-label="Настройки">
            <button type="button" onClick={() => {
              setSettingsOpen(false)
              if (user) onTabChange('Профиль')
              else onAccountClick()
            }}>Аккаунт и данные</button>
            <button type="button" onClick={() => {
              setSettingsOpen(false)
              if (user) onTabChange('Ваши отзывы')
              else onAccountClick()
            }}>Ваши оставленные отзывы</button>
            <div className="settings-style">
              <span>Стиль сайта</span>
              <div role="group" aria-label="Стиль сайта">
                <button
                  type="button"
                  aria-pressed={theme === 'light'}
                  className={theme === 'light' ? 'active' : ''}
                  onClick={() => {
                    if (theme !== 'light') onThemeToggle()
                  }}
                >Светлый</button>
                <button
                  type="button"
                  aria-pressed={theme === 'dark'}
                  className={theme === 'dark' ? 'active' : ''}
                  onClick={() => {
                    if (theme !== 'dark') onThemeToggle()
                  }}
                >Тёмный</button>
              </div>
            </div>
          </section>
        )}
      </div>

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
