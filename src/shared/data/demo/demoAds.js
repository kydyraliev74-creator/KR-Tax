// Демо-поездки для показа сайта (например, на защите проекта).
// Это НЕ настоящие объявления: в Firestore они не записываются, у каждого есть пометка demo: true.
// Телефоны вида +996 000 … заведомо не существуют, чтобы никто не позвонил реальному человеку.
import { avatarPhoto, carPhoto, interiorPhoto } from './demoArt.js'
import { CAR_PHOTOS } from './demoCarPhotos.js'

// Водители (вымышленные люди).
const DRIVERS = [
  { name: 'Азамат Токтогулов', style: 'kalpak', beard: false },
  { name: 'Бакыт Асанов', style: 'short', beard: true },
  { name: 'Нурлан Жумабеков', style: 'cap', beard: false },
  { name: 'Айгерим Бекова', style: 'long', beard: false },
  { name: 'Эрлан Садыков', style: 'short', beard: false },
  { name: 'Кубанычбек Алиев', style: 'kalpak', beard: true },
  { name: 'Улан Турдубаев', style: 'short', beard: false },
  { name: 'Тилек Осмонов', style: 'cap', beard: true },
  { name: 'Асель Ниязова', style: 'scarf', beard: false },
  { name: 'Мирлан Исаков', style: 'short', beard: false },
  { name: 'Чынгыз Эсенов', style: 'kalpak', beard: false },
  { name: 'Данияр Касымов', style: 'short', beard: true },
]

// Маршруты: откуда, куда, область, район (как в справочнике locations), цена, время в пути.
const ROUTES = [
  ['Бишкек', 'Ош', 'Ошская область', '', 2200, '10–11 ч'],
  ['Бишкек', 'Каракол', 'Иссык-Кульская область', 'Тюпский район', 900, '6 ч'],
  ['Бишкек', 'Чолпон-Ата', 'Иссык-Кульская область', 'Иссык-Кульский район', 700, '4 ч'],
  ['Бишкек', 'Нарын', 'Нарынская область', 'Нарынский район', 1000, '5 ч'],
  ['Бишкек', 'Талас', 'Таласская область', 'Таласский район', 900, '5 ч'],
  ['Бишкек', 'Джалал-Абад', 'Джалал-Абадская область', '', 1800, '9 ч'],
  ['Бишкек', 'Токтогуль', 'Джалал-Абадская область', 'Токтогульский район', 1200, '5–6 ч'],
  ['Бишкек', 'Баткен', 'Баткенская область', 'Баткенский район', 2800, '14 ч'],
  ['Ош', 'Бишкек', 'Чуйская область', '', 2200, '10–11 ч'],
  ['Ош', 'Узген', 'Ошская область', 'Узгенский район', 300, '1 ч'],
  ['Ош', 'Кызыл-Кия', 'Баткенская область', 'Баткенский район', 500, '1,5 ч'],
  ['Бишкек', 'Кара-Балта', 'Чуйская область', 'Жайылский район', 200, '1 ч'],
  ['Бишкек', 'Токмок', 'Чуйская область', 'город Токмок', 150, '1 ч'],
  ['Бишкек', 'Кочкор', 'Нарынская область', 'Кочкорский район', 600, '3,5 ч'],
  ['Бишкек', 'Боконбаево', 'Иссык-Кульская область', 'Тонский район', 800, '5 ч'],
  ['Каракол', 'Бишкек', 'Чуйская область', '', 900, '6 ч'],
  ['Бишкек', 'Кемин', 'Чуйская область', 'Кеминский район', 250, '1,5 ч'],
  ['Талас', 'Бишкек', 'Чуйская область', '', 900, '5 ч'],
  ['Бишкек', 'Казарман', 'Джалал-Абадская область', 'Тогуз-Тороуский район', 1500, '8 ч'],
  ['Нарын', 'Ат-Башы', 'Нарынская область', 'Ат-Башынский район', 300, '1 ч'],
  ['Джалал-Абад', 'Таш-Кумыр', 'Джалал-Абадская область', 'Ала-Букинский район', 400, '2 ч'],
  ['Бишкек', 'Тамчы', 'Иссык-Кульская область', 'Иссык-Кульский район', 650, '3,5 ч'],
]

// Машины: модель, тип кузова (для рисунка), цвет, мест, цвет салона.
const CARS = [
  ['Toyota Alphard', 'minivan', '#f4f4f2', 6, 'black'],
  ['Honda Odyssey', 'minivan', '#2b2f36', 6, 'gray'],
  ['Lexus RX 350', 'suv', '#8a1f24', 4, 'beige'],
  ['Toyota Camry 70', 'sedan', '#1f2a44', 4, 'black'],
  ['Mercedes-Benz Sprinter', 'van', '#e9edf1', 14, 'gray'],
  ['Honda Fit', 'hatch', '#2e86de', 4, 'gray'],
  ['Toyota Estima', 'minivan', '#b8bec6', 6, 'beige'],
  ['Hyundai Starex', 'van', '#d9dde2', 8, 'gray'],
  ['Kia K5', 'sedan', '#c0392b', 4, 'black'],
  ['Toyota Land Cruiser Prado', 'suv', '#ecebe6', 5, 'brown'],
  ['Subaru Outback', 'suv', '#3f6b4f', 4, 'black'],
  ['Mercedes-Benz E-Class', 'sedan', '#111418', 4, 'beige'],
  ['Honda Stepwgn', 'minivan', '#7f8c99', 6, 'gray'],
  ['Chevrolet Cobalt', 'sedan', '#d5d8dc', 4, 'gray'],
  ['Lexus GX 460', 'suv', '#1c1f24', 5, 'brown'],
  ['Toyota Ipsum', 'minivan', '#5d6d7e', 6, 'beige'],
  ['Hyundai Sonata', 'sedan', '#ffffff', 4, 'black'],
  ['Volkswagen Golf', 'hatch', '#d35400', 4, 'black'],
  ['Mitsubishi Delica', 'van', '#4b5d43', 7, 'gray'],
  ['Toyota Highlander', 'suv', '#6e2c00', 5, 'beige'],
  ['Kia Carnival', 'minivan', '#24313f', 7, 'black'],
  ['Toyota Corolla', 'sedan', '#95a5a6', 4, 'gray'],
]

const PLATE_LETTERS = ['ABC', 'KGZ', 'AAM', 'BTR', 'OSH', 'NAR', 'TLS', 'EKB', 'AKM', 'BMK']
const SCENES = ['mountains', 'lake', 'city', 'sunset', 'steppe', 'night']
const TIMES = ['06:00', '07:30', '08:00', '09:00', '10:30', '12:00', '14:00', '15:30', '17:00', '19:00', '21:00']
// Сдвиг даты относительно сегодня: много поездок сегодня и завтра, несколько прошедших.
const DAY_OFFSETS = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 4, 5, 7, 10, -1, -3, -6, 0, 1]

const DESCRIPTIONS = [
  'Кондиционер, зарядка для телефона, вода в дорогу. Беру багаж до 2 сумок на человека.',
  'Машина в отличном состоянии, зимняя резина. Остановка на обед по пути.',
  'Выезжаю точно по времени. Могу забрать с адреса в пределах города.',
  'Детское кресло есть по запросу. Не курю, в салоне чисто.',
  'Еду через перевал, опыт вождения 15 лет. Большой багажник.',
  'Музыка по желанию пассажиров, Wi-Fi в машине. Оплата наличными или переводом.',
  'Возможна посылка — уточняйте заранее. Довезу до двери.',
  'Комфортные кресла, много места для ног. Подходит для семьи с детьми.',
]

function dateWithOffset(today, offset) {
  const [year, month, day] = today.split('-').map(Number)
  const date = new Date(year, month - 1, day + offset)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const avatarCache = new Map()
function driverAvatar(index) {
  if (!avatarCache.has(index)) {
    const driver = DRIVERS[index]
    avatarCache.set(index, avatarPhoto({ seed: index * 7 + 3, style: driver.style, beard: driver.beard }))
  }
  return avatarCache.get(index)
}

// Список демо-поездок относительно сегодняшней даты (YYYY-MM-DD).
export function buildDemoAds(today) {
  return ROUTES.map(([from, to, oblast, district, price, duration], index) => {
    const [car, body, color, seatsTotal, interior] = CARS[index % CARS.length]
    const driverIndex = index % DRIVERS.length
    const region = String((index % 8) + 1).padStart(2, '0')
    const plate = `${region} KG ${String(100 + ((index * 137) % 900))} ${PLATE_LETTERS[index % PLATE_LETTERS.length]}`
    const scene = SCENES[index % SCENES.length]
    const seats = Math.max(1, Math.min(seatsTotal, 1 + ((index * 5) % seatsTotal)))
    const phoneTail = String(100000 + index * 7919).slice(-6)
    return {
      id: `demo-${index + 1}`,
      demo: true,
      from,
      to,
      oblast,
      district,
      date: dateWithOffset(today, DAY_OFFSETS[index % DAY_OFFSETS.length]),
      time: TIMES[(index * 3) % TIMES.length],
      seats,
      price: `${price} сом`,
      car,
      plate,
      description: `${DESCRIPTIONS[index % DESCRIPTIONS.length]} В пути примерно ${duration}.`,
      phone: `+996 000 ${phoneTail.slice(0, 3)} ${phoneTail.slice(3)}`,
      telegram: '',
      ownerUid: `demo-driver-${driverIndex + 1}`,
      driverName: DRIVERS[driverIndex].name,
      // Фото создаются при первом обращении (геттер), чтобы не рисовать всё сразу.
      get driverPhoto() {
        return driverAvatar(driverIndex)
      },
      get photos() {
        const cache = photoCache.get(index)
        if (cache) return cache
        // Настоящие фото модели (Wikimedia Commons), если нашлись; иначе — нарисованные.
        const real = CAR_PHOTOS[car] || []
        const list = real.length
          ? [...real, interiorPhoto({ seats: interior, seed: index + 9 })]
          : [
            carPhoto({ body, color, scene, seed: index + 1, plate: plate.replace(' KG', '') }),
            carPhoto({ body, color, scene: SCENES[(index + 2) % SCENES.length], seed: index + 50 }),
            interiorPhoto({ seats: interior, seed: index + 9 }),
          ]
        photoCache.set(index, list)
        return list
      },
    }
  })
}

const photoCache = new Map()
