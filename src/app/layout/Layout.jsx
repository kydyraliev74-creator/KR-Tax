import Footer from '../../widgets/Footer/Footer.jsx'
import Header from '../../widgets/Header/Header.jsx'
import BanNotice from './BanNotice.jsx'
import DataStatus from './DataStatus.jsx'
import ImpersonationBanner from './ImpersonationBanner.jsx'

// Каркас сайта: шапка, служебные полосы, основная часть, подвал.
// headerProps / footerProps передаются в Header и Footer как есть.
// mainProps — обработчики свайпов для <main>; overlays — окна и плавающие кнопки поверх страницы.
function Layout({
  theme, headerProps, footerProps, viewAsUser, onLeaveViewAs,
  banNotice, onCloseBanNotice, dataLoading, dataError, mainProps, overlays, children,
}) {
  return (
    <div id="top" className="app-shell" data-theme={theme}>
      <Header theme={theme} {...headerProps} />

      {viewAsUser && <ImpersonationBanner user={viewAsUser} onLeave={onLeaveViewAs} />}
      {banNotice && <BanNotice message={banNotice} onClose={onCloseBanNotice} />}
      <DataStatus loading={dataLoading} error={dataError} />

      <main className="main-content" {...mainProps}>
        {children}
      </main>

      {overlays}
      <Footer {...footerProps} />
    </div>
  )
}

export default Layout
