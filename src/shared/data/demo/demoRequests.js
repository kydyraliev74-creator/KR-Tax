// Демо-объявления пассажиров «Ищу машину». В Firestore не пишутся, у каждого demo: true.
// Телефоны вида +996 000 … заведомо не существуют.

const REQUESTS = [
  ['Бишкек', 'Нарын', 0, '18:00', 2, '1000 сом', 'Двое взрослых, одна сумка. Можно забрать с Ошского рынка.', 'Айпери'],
  ['Бишкек', 'Каракол', 1, '07:00', 1, '', 'Студентка, еду домой на каникулы. Багаж небольшой.', 'Мээрим'],
  ['Ош', 'Бишкек', 1, '', 3, '2000 сом с человека', 'Семья с ребёнком 5 лет, нужно детское кресло.', 'Бакытбек'],
  ['Бишкек', 'Чолпон-Ата', 2, '09:00', 4, '', 'Компания друзей, едем отдыхать на выходные.', 'Нурсултан'],
  ['Талас', 'Бишкек', 2, '06:30', 1, '800 сом', 'Утром нужно быть в Бишкеке к 12:00.', 'Гулзат'],
  ['Бишкек', 'Токтогуль', 3, '', 2, '', 'Можно и в соседний день, сроки гибкие.', 'Эрмек'],
  ['Каракол', 'Бишкек', 4, '14:00', 1, '900 сом', 'Есть одна большая сумка.', 'Айдай'],
  ['Бишкек', 'Джалал-Абад', 6, '20:00', 2, '', 'Ночью тоже удобно. Не курим.', 'Таалай'],
]

function dateWithOffset(today, offset) {
  const [year, month, day] = today.split('-').map(Number)
  const date = new Date(year, month - 1, day + offset)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function buildDemoRequests(today) {
  return REQUESTS.map(([from, to, offset, time, seats, price, comment, ownerName], index) => {
    const tail = String(200000 + index * 6151).slice(-6)
    return {
      id: `demo-request-${index + 1}`,
      demo: true,
      from,
      to,
      date: dateWithOffset(today, offset),
      time,
      seats,
      price,
      comment,
      ownerName,
      ownerUid: `demo-passenger-${index + 1}`,
      phone: `+996 000 ${tail.slice(0, 3)} ${tail.slice(3)}`,
      createdAt: new Date(Date.now() - (index + 1) * 3600000).toISOString(),
    }
  })
}
