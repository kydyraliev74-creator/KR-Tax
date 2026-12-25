import { TABS } from '../../app/router/routes.js'

// Разделы личного кабинета: подпись в меню, иконка, заголовок и подзаголовок страницы.
// external — пункт ведёт на другую вкладку сайта (вне кабинета), например «Мои поездки» водителя.
export function getAccountSections(role) {
  return [
    {
      tab: TABS.profile,
      icon: 'user',
      label: 'Моя информация',
      subtitle: 'Имя, фото и контакты вашего аккаунта',
    },
    ...(role === 'driver'
      ? [{ tab: TABS.myAds, icon: 'car', label: 'Мои поездки', external: true }]
      : []),
    {
      tab: TABS.history,
      icon: 'history',
      label: 'История поездок',
      subtitle: role === 'driver' ? 'Ваши прошедшие поездки' : 'Ваши запросы на бронирование и их статусы',
    },
    {
      tab: TABS.reviews,
      icon: 'star',
      label: 'Мои отзывы',
      subtitle: 'Оценки водителей после ваших поездок',
    },
  ]
}
