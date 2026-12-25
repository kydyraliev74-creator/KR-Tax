import { ADMIN_PATH } from '../../admin/adminAccess.js'

// Вкладки-«страницы» сайта. Роутера-библиотеки нет: вкладку хранит состояние activeTab.
export const TABS = {
  today: 'Сегодня',
  byDate: 'По дате',
  requests: 'Ищут машину',
  myAds: 'Мои Обьявления',
  history: 'История поездок',
  profile: 'Профиль',
  reviews: 'Ваши отзывы',
}

// Вкладки со списком объявлений (поиск, фильтр по маршруту, карточки).
export const LISTING_TABS = [TABS.today, TABS.byDate, TABS.myAds]

export function isListingTab(tab) {
  return LISTING_TABS.includes(tab)
}

// Служебный адрес /admin (со слешем в конце или без).
export function isAdminPath(pathname) {
  return pathname.replace(/\/+$/, '') === ADMIN_PATH
}

// Через сколько минут бездействия админ-панель закрывается и снова спрашивает пароль.
export const ADMIN_IDLE_MINUTES = 15
