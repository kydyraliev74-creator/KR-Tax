import { TABS } from './routes.js'

// Разделы меню в порядке отображения. Тот же порядок используется для свайпов.
// Админ-панели здесь нет: она открывается только по адресу /admin.
export function getNavTabs(role, hasUser) {
  return [
    TABS.today,
    TABS.byDate,
    TABS.requests,
    ...(role === 'driver' ? [TABS.myAds] : []),
    ...(hasUser ? [TABS.history] : []),
  ]
}

// Подпись и иконка раздела в меню (ключ вкладки остаётся прежним).
export const TAB_META = {
  [TABS.today]: { label: 'Сегодня', icon: 'today' },
  [TABS.byDate]: { label: 'Все поездки', icon: 'calendar' },
  [TABS.requests]: { label: 'Ищут машину', icon: 'users' },
  [TABS.myAds]: { label: 'Мои поездки', icon: 'car' },
  [TABS.history]: { label: 'История', icon: 'history' },
  [TABS.profile]: { label: 'Профиль', icon: 'user' },
  [TABS.reviews]: { label: 'Отзывы', icon: 'star' },
}
