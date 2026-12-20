import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import taxiEmblem from '../../assets/components/svg/taxi-emblem.svg'
import { getNavTabs } from '../../navigation.js'

const DestinationMap = lazy(() => import('../DestinationMap/DestinationMap.jsx'))

const LISTING_TABS = ['Сегодня', 'По дате', 'Мои Обьявления']

function Header({
  activeTab,
  onTabChange,
  locations,
  ads,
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
  const hasDestination = Boolean(selectedOblast || selectedDistrict || selectedSettlement)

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
        {getNavTabs(role, Boolean(user)).map((tab) => (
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
          className={destinationOpen || hasDestination ? 'nav-tab active' : 'nav-tab'}
          onClick={() => setDestinationOpen(true)}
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
        <Suspense fallback={null}>
          <DestinationMap
            open={destinationOpen}
            onClose={() => setDestinationOpen(false)}
            onShowResults={() => {
              setDestinationOpen(false)
              if (!LISTING_TABS.includes(activeTab)) onTabChange('По дате')
            }}
            theme={theme}
            locations={locations}
            ads={ads}
            selectedOblast={selectedOblast}
            selectedDistrict={selectedDistrict}
            selectedSettlement={selectedSettlement}
            onOblastChange={onOblastChange}
            onDistrictChange={onDistrictChange}
            onSettlementChange={onSettlementChange}
            onClear={onClearDestination}
          />
        </Suspense>
      )}
    </header>
  )
}

export default Header
