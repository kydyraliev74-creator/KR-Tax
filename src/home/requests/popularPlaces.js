import { locations } from '../../shared/data/locations.js'

// Подсказки для полей «Откуда / Куда»: крупные города + все населённые пункты из справочника.
const TOP = ['Бишкек', 'Ош', 'Джалал-Абад', 'Каракол', 'Нарын', 'Талас', 'Баткен', 'Чолпон-Ата', 'Токмок', 'Кара-Балта']

export const POPULAR_PLACES = [...new Set([
  ...TOP,
  ...Object.values(locations).flatMap((districts) => Object.values(districts).flat()),
])]
