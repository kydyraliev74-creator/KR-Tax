import { lazy, Suspense } from 'react'
import taxiEmblem from '../../assets/components/svg/taxi-emblem.svg'
import Icon from '../../assets/components/svg/Icons.jsx'
import { getNavTabs } from '../../app/router/navigation.js'
import { TABS, isListingTab } from '../../app/router/routes.js'
import AccountMenu from './AccountMenu.jsx'
import NavTabs from './NavTabs.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { useScrollDirection } from '../../hooks/useScrollDirection.js'
import styles from './Header.module.scss'
import { t } from '../../shared/i18n/i18n.js'
import { placeName } from '../../shared/i18n/places.js'
import LanguageSwitcher from '../../shared/ui/LanguageSwitcher.jsx'

const DestinationMap = lazy(() => import('../DestinationMap/DestinationMap.jsx'))

// Шапка сайта: логотип, разделы, «Куда ехать?» (карта), тема и аккаунт.
function Header({
  activeTab, onTabChange, locations, ads,
  selectedOblast, selectedDistrict, selectedSettlement,
  onOblastChange, onDistrictChange, onSettlementChange, onClearDestination,
  mapOpen, onMapOpenChange,
  theme, onThemeToggle, role, user, onAccountClick, onSignOut,
}) {
  const { scrolled, dockHidden } = useScrollDirection()
  const hasDestination = Boolean(selectedOblast || selectedDistrict || selectedSettlement)
  const destinationLabel = placeName(selectedSettlement)
    || placeName(selectedDistrict)?.replace(/ (район|району|District)$/, '')
    || placeName(selectedOblast)?.replace(/ (область|облусу|Region)$/, '')

  return (
    <header className={styles.header} data-scrolled={scrolled} data-dock-hidden={dockHidden}>
      <div className={styles.inner}>
        <button type="button" className={styles.brand} onClick={() => onTabChange(TABS.today)} aria-label={t('KR Taxi — на главную')}>
          <img className={styles.brandMark} src={taxiEmblem} alt="" />
          <span className={styles.brandText}>
            <strong>KR Taxi</strong>
            <small>{t('поездки по Кыргызстану')}</small>
          </span>
        </button>

        <NavTabs tabs={getNavTabs(role, Boolean(user))} activeTab={activeTab} onTabChange={onTabChange} />

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.routeButton}
            data-active={hasDestination}
            onClick={() => onMapOpenChange(true)}
            aria-expanded={mapOpen}
            aria-label={hasDestination ? t('Куда ехать: {place}. Изменить на карте', { place: destinationLabel }) : t('Куда ехать? Выбрать на карте')}
          >
            <Icon name="map" size={18} />
            <span>{hasDestination ? destinationLabel : t('Куда ехать?')}</span>
          </button>
          <LanguageSwitcher />
          <ThemeToggle theme={theme} onToggle={onThemeToggle} />
          <AccountMenu user={user} onTabChange={onTabChange} onLogin={onAccountClick} onSignOut={onSignOut} />
        </div>
      </div>

      {mapOpen && (
        <Suspense fallback={null}>
          <DestinationMap
            open={mapOpen}
            onClose={() => onMapOpenChange(false)}
            onShowResults={() => {
              onMapOpenChange(false)
              if (!isListingTab(activeTab) || activeTab === TABS.today) onTabChange(TABS.byDate)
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
