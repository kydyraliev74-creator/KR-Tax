import { lazy, Suspense } from 'react'
import HomePage from '../../home/HomePage.jsx'
import RequestsPage from '../../home/requests/RequestsPage.jsx'
import AccountLayout from '../../widgets/Account/AccountLayout.jsx'
import HistoryPage from '../../widgets/History/HistoryPage.jsx'
import ProfilePage from '../../widgets/Profile/ProfilePage.jsx'
import { TABS, isListingTab } from './routes.js'
import { t } from '../../shared/i18n/i18n.js'

const ReviewsPage = lazy(() => import('../../widgets/Reviews/Reviews.jsx'))

// Показывает «страницу» для выбранной вкладки (роутер сайта).
// Вкладки с объявлениями — главная (HomePage). Профиль, история и отзывы —
// разделы личного кабинета (AccountLayout), только для вошедших.
function TabContent({ tab, user, userKey, homeProps, requestsProps, historyProps, profileProps, reviewsProps, accountProps }) {
  if (isListingTab(tab)) return <HomePage tab={tab} {...homeProps} />
  // «Ищут машину» видят все, даже гости; публиковать — после входа.
  if (tab === TABS.requests) return <RequestsPage {...requestsProps} />
  if (!user) return null

  let page = null
  if (tab === TABS.history) page = <HistoryPage {...historyProps} />
  if (tab === TABS.profile) page = <ProfilePage key={userKey} {...profileProps} />
  if (tab === TABS.reviews) {
    page = (
      <Suspense fallback={<p className="firebase-status" role="status">{t('Загружаем отзывы…')}</p>}>
        <ReviewsPage user={user} {...reviewsProps} />
      </Suspense>
    )
  }
  if (!page) return null

  return (
    <AccountLayout tab={tab} user={user} {...accountProps}>
      {page}
    </AccountLayout>
  )
}

export default TabContent
