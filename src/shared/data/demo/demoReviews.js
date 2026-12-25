// Демо-отзывы о демо-водителях (ownerUid вида demo-driver-N из demoAds.js), чтобы на защите
// было видно рейтинг на карточках и отзывы на странице поездки. В Firestore не пишутся.
import { seeded } from './demoArt.js'

const DRIVER_COUNT = 12
const NAMES = ['Айжан', 'Бекзат', 'Гульнара', 'Дастан', 'Жылдыз', 'Канат', 'Мээрим', 'Нурбек', 'Самара', 'Тимур', 'Чолпон', 'Элнура', 'Арсен', 'Венера']
const COMMENTS = [
  'Доехали быстро и спокойно, машина чистая. Рекомендую!',
  'Водитель вежливый, помог с багажом. Выехали точно по времени.',
  'Аккуратно ехал через перевал, всё отлично.',
  'Комфортная поездка, остановились пообедать по пути.',
  'Всё хорошо, только выехали на 15 минут позже.',
  'Довёз до самого дома, спасибо большое!',
  'Отличный водитель, поеду ещё раз.',
  '',
  'В салоне тепло, есть зарядка для телефона. Спасибо!',
  'Нормально, но музыка была громковата.',
]

function dayBefore(today, days) {
  const [year, month, day] = today.split('-').map(Number)
  const date = new Date(year, month - 1, day - days, 12)
  return date.toISOString()
}

export function buildDemoReviews(today) {
  const reviews = []
  for (let driver = 1; driver <= DRIVER_COUNT; driver += 1) {
    const random = seeded(driver * 31)
    const count = 3 + Math.floor(random() * 12)
    for (let index = 0; index < count; index += 1) {
      const roll = random()
      reviews.push({
        id: `demo-review-${driver}-${index}`,
        demo: true,
        tripId: `demo-trip-${driver}-${index}`,
        driverUid: `demo-driver-${driver}`,
        clientName: NAMES[Math.floor(random() * NAMES.length)],
        rating: roll > 0.92 ? 3 : roll > 0.68 ? 4 : 5,
        comment: COMMENTS[Math.floor(random() * COMMENTS.length)],
        createdAt: dayBefore(today, 2 + index * 6 + Math.floor(random() * 5)),
      })
    }
  }
  return reviews
}
