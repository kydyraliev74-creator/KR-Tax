import SearchEmptyIcon from '../assets/components/svg/SearchEmptyIcon.jsx'
import EmptyState from '../shared/ui/EmptyState.jsx'
import AdCard from './AdCard.jsx'
import { t } from '../shared/i18n/i18n.js'

// Сетка карточек поездок или заглушка «ничего не найдено».
function AdList({ ads, today, ratings = {}, editableUid, openMenuId, onOpenAd, onToggleMenu, onEdit, onDelete, emptyAction }) {
  if (ads.length === 0) {
    return (
      <EmptyState icon={<SearchEmptyIcon />} title={t('Подходящих поездок пока нет')} action={emptyAction}>
        {t('Попробуйте другой город, сбросьте маршрут или загляните во вкладку «Все поездки».')}
      </EmptyState>
    )
  }

  return (
    <section className="ad-list" aria-live="polite">
      {ads.map((ad, index) => (
        <AdCard
          key={ad.id}
          ad={ad}
          index={index}
          today={today}
          rating={ratings[ad.ownerUid]}
          editable={Boolean(editableUid) && ad.ownerUid === editableUid}
          menuOpen={openMenuId === ad.id}
          onOpen={onOpenAd}
          onToggleMenu={() => onToggleMenu(openMenuId === ad.id ? null : ad.id)}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </section>
  )
}

export default AdList
