# AGENTS.md — контекст проекта для ИИ-ассистентов

Этот файл вводит в курс дела любого ИИ-агента (GitHub Copilot, Codex, Cursor, Claude и т.д.), который работает с проектом в VS Code. Прочитай его целиком перед любыми изменениями.

## Общение с владельцем

- Отвечай **на русском языке**, просто и по шагам: владелец проекта — начинающий разработчик.
- Перед крупными изменениями коротко объясни план. После изменений скажи, что сделано и как проверить.
- Не делай `git commit` / `git push` и не деплой в Firebase без прямой просьбы.

## Что это за проект

**KR Taxi** — веб-приложение (доска объявлений) о междугородних поездках по Кыргызстану. Водители публикуют поездки, пассажиры находят их и связываются с водителем напрямую (телефон / WhatsApp / Telegram). Оплаты и подтверждения поездок на сайте нет. Интерфейс полностью на русском.

## Стек

- **React 19** + **Vite 8**, JavaScript (JSX), **без TypeScript** и **без роутера**: «страницы» — это вкладки, переключаемые состоянием `activeTab` в `src/app/App.jsx` (какая вкладка какую страницу показывает — `src/app/router/TabContent.jsx`).
- Стили: глобальные `src/index.css`, `src/app/App.css` + **SCSS-модули** (`*.module.scss`) у виджетов.
- **Firebase** (проект `kr-taxi-b87c5`) на **бесплатном тарифе Spark** — владелец хочет, чтобы всё было бесплатно. Используются только Authentication (номер+пароль без SMS, Google) и Cloud Firestore. **Storage, Cloud Functions и SMS на Spark недоступны — не добавляй код, который на них опирается.** SMS-вход выключен флагом `SMS_AUTH_ENABLED` в `src/widgets/Auth/useAuthFlow.js`.
- ИИ-чат на сайте: **Google Gemini через Firebase AI Logic** (`src/widgets/AiChat/gemini.js`, пакет `firebase/ai`, бэкенд «Gemini Developer API»). Работает на бесплатном Spark, без Cloud Functions и без секретных ключей в коде. Один раз владелец включает его: Firebase Console → **AI Logic** → «Начать» → **Gemini Developer API**. Старая функция `functions/index.js` (Groq) для чата больше не используется.
- Дизайн «Горизонт»: шрифты **Manrope** (заголовки, `--font-display`) и **Inter** (текст, `--font`), все цвета — CSS-переменные в `src/index.css` (светлая/тёмная тема подменяют переменные). Глобальные стили — `src/app/App.scss`, иконки — `src/assets/components/svg/Icons.jsx` (`<Icon name="map" />`).
- Линтер: ESLint 10 (flat config), `functions/` из линта исключён.

## Команды

Все команды запускать **из папки `krtax`** (здесь лежит `package.json`, в родительской папке `KR Tax` его нет).

```sh
npm install      # зависимости
npm run dev      # dev-сервер: http://localhost:5173
npm run build    # production-сборка в dist/
npm run lint     # проверка кода
```

После изменений кода обязательно прогоняй `npm run lint` и `npm run build`.

### Известная проблема с `npm run dev`

Ошибка `Found another Vite dev process for this project ... Pass --bypass-lock` означает, что прошлый dev-сервер завершился аварийно и оставил lock-файл. Если сервер реально не запущен (порт 5173 не отвечает), удали папку `node_modules/.vite/lock` и запусти снова. Останавливать сервер нужно через `Ctrl+C`. Проект лежит в OneDrive, синхронизация может мешать служебным файлам.

## Структура

```
krtax/
├── index.html              # точка входа HTML, шрифты Manrope + Inter (Google Fonts)
├── src/
│   ├── main.jsx            # монтирование React → app/App.jsx
│   ├── firebase.jsx        # инициализация Firebase (app, auth, db)
│   ├── utils.js            # сжатие фото, телефоны, форматирование ID, тексты ошибок
│   ├── app/
│   │   ├── App.jsx         # корень (~350 строк): связывает хуки, вкладки, /admin, окна
│   │   ├── App.scss        # глобальные стили сайта (цвета — переменные из index.css)
│   │   ├── layout/         # Layout (шапка+полосы+main+подвал), SwipeSlides, баннеры
│   │   └── router/         # routes.js (TABS, isAdminPath), navigation.js (меню и свайпы),
│   │                       # usePathname, TabContent (вкладка → страница), AdminRoute (/admin)
│   ├── home/               # главная: HomePage, SearchPanel, AdList, AdCard, DriverDashboard,
│   │   │                   # useAdListing (фильтр объявлений), AdDetails + RouteMap
│   │   └── AdForm/         # окно «Добавить поездку»: useAdForm, AdFormModal, LocationFields, PhotoPicker
│   ├── shared/             # общее: ui/ (Modal, EmptyState, LoadingScreen), data/locations.js,
│   │                       # date.js, userAccount.js (7-значный ID, пароль к номеру)
│   ├── assets/components/svg/  # иконки как компоненты (EyeIcon, GoogleIcon…) и taxi-emblem.svg
│   ├── hooks/              # useTheme, usePublicData, useUserActivity, useBanWatch,
│   │                       # useIdleTimeout, useSwipeNavigation
│   ├── admin/              # adminAccess.js, bans.js, AdminGate (пароль), AdminPanel (только связывает части)
│   │   └── panel/          # дашборд: AdminSidebar, AdminTopbar, StatCard, ChartCard, charts/ (SVG-графики
│   │                       # без библиотек), overview/ (раздел «Обзор»), sections/ (остальные разделы),
│   │                       # хуки useAdminData / useAdminStats / useAdminActions, стили admin.module.scss
│   └── widgets/            # Header, Footer, News, Reviews, AiChat, DestinationMap, Account (каркас личного кабинета),
│                           # Auth (useAuthFlow + AuthModal и поля шагов), Profile, History, SwipeTabs
├── functions/              # Cloud Functions (отдельный package.json, Node 22)
│   ├── index.js            # функция chat → Groq, системный промпт помощника
│   └── scripts/set-admin-password.mjs
├── firestore.rules         # правила доступа Firestore
├── storage.rules           # правила доступа Storage
└── firebase.json
```

## Данные (Firestore)

| Коллекция | Что хранит |
|---|---|
| `users/{uid}` | профиль: `uid`, `name`, `phone`, `email`, `role` (`client` / `driver` / `admin`), `photo`, `registeredAt`, `userNumber` (7-значный ID) |
| `counters/users` | счётчик для выдачи `userNumber` (`0000001` зарезервирован за админом) |
| `ads/{id}` | объявления водителей, поле `ownerUid` |
| `trips/{id}` | запросы на бронирование: `clientUid`, `driverUid`, `adId`, `seats`, `passengerName`, `status` (строки из `src/shared/tripStatus.js`). Читают пассажир и водитель; водитель ставит «Подтверждена / Отклонена / Завершена», пассажир — «Отменена» (только пока ждёт ответа). Подтверждение — транзакция в `useDriverRequests`: статус + минус места в объявлении |
| `reviews/{tripId}` | отзывы о поездке, **публичные**: `driverUid` (по нему рейтинг — `shared/ratings.js`), `clientName`, `rating`, `comment`. Оставить можно только о подтверждённой поездке |
| `rideRequests/{id}` | «Ищу машину» — объявления пассажиров (вкладка «Ищут машину», `src/home/requests/`). Поля и лимиты проверяет `firestore.rules` |
| `news/{id}` | новости (управляются из админ-панели) |
| `settings/public` | реквизиты поддержки |
| `phoneLogins/{996XXXXXXXXX}` | связка «номер → email» для входа по номеру тем, кто регистрировался с email (`src/shared/phoneLogin.js`); читать один номер может любой, список — никто |
| `adminLog/{id}` | журнал действий админов (бан, разбан, вход в аккаунт); пишет только сервер |

Фото (профили, машины, новости) хранятся **прямо в документах Firestore** как сжатые data-URL (`compressCarPhoto` / `compressProfilePhoto` / `compressNewsPhoto` в `utils.js`). Документ Firestore — максимум 1 МБ, поэтому лимиты: авто ~150 КБ × 5, аватар ~60 КБ, новость ~220 КБ. Не увеличивай их.

## Важные правила и ловушки

1. **Список администраторов задан в двух местах**: `src/admin/adminAccess.js` (`ADMIN_EMAILS`, `ADMIN_PHONES`) и `firestore.rules` (функция `isAdminAccount`). Меняешь один — меняй и второй.
2. **Любое новое поле или коллекция в Firestore требует правок в `firestore.rules`**, иначе запись упадёт с `permission-denied`. Правила начинают работать только после деплоя (`firebase deploy --only firestore:rules,storage`), а деплой делает владелец.
3. Права в правилах: объявления создаёт/меняет только `driver`-владелец, удаляет владелец или админ; список пользователей читает только админ; `userNumber` и `uid` менять нельзя.
4. **Вход и регистрация** — отдельная страница (`src/app/router/AccountRoute.jsx` → `src/widgets/Auth/AuthPage.jsx`, общий вид — `src/shared/ui/FormPage.jsx`, как у входа в админку). Поле входа одно: «Email или номер телефона» (`resolveLoginEmail`). При регистрации номер обязателен, email по желанию: с email аккаунт Firebase создаётся на этот email и пишется `phoneLogins`; без email — телефон превращается в email вида `...@phone.krtaxi.kg` (см. `phoneToEmail` в `utils.js`).
5. Тема (светлая/тёмная) хранится в `localStorage` под ключом `krtax-theme`.
6. Ключ `apiKey` в `src/firebase.jsx` публичный, это нормально для Firebase Web. **Секреты (ключ Groq и т.п.) никогда не клади во фронтенд** — только в Secret Manager для функций.
7. **ИИ-чат «Айдана»** (`src/widgets/AiChat/`): `gemini.js` — подключение и цепочка моделей `GEMINI_MODELS` (при лимите 429/404 переключается на следующую), `prompt.js` — характер и знания помощницы (сюда же попадает список ближайших поездок), `useGeminiChat.js` — история (только в localStorage браузера), стриминг, «стоп», «заново»; `useSpeech.js` — голосовой ввод и озвучка (бесплатно, средствами браузера). Поиск Google включается автоматически (`googleSearch`), источники показываются под ответом. Если Gemini не включён в консоли — в чате выводится понятная подсказка. Айдана пишет в ответах служебные метки (правила — в конце `prompt.js`): `[[trip:ID]]` → карточка поездки (`ChatTripCard`), `[[suggest: А | Б | В]]` → кнопки-подсказки (`ChatSuggestions`); разбор — `chatTokens.js`. Лицо помощницы — SVG-цветок `AiOrb.jsx`.
8. `src/app/App.jsx` только связывает части. Новые блоки интерфейса не дописывай в него — делай компоненты в папках по назначению (см. раздел «Папки и компоненты»).
9. README местами устарел (там написан вход только по SMS). Актуальное поведение смотри в коде.
10. **Админ-панель скрыта**: её нет в меню (`src/app/router/navigation.js`), она открывается только по адресу `/admin` (`ADMIN_PATH` в `adminAccess.js`) и только после ввода пароля администратора (`src/admin/AdminGate.jsx`). Флаг «пароль введён» хранится в памяти (`adminUnlockedUid` в `src/app/App.jsx`, автоблокировка — хук `useIdleTimeout`) и сбрасывается при перезагрузке, при уходе с `/admin` и после `ADMIN_IDLE_MINUTES` (15) минут бездействия. Не возвращай вкладку в меню. В панели есть раздел «Журнал» (читает `adminLog`), фильтр «Заблокированные», удаление всех объявлений пользователя и удаление отзывов (правила разрешают `delete` отзывов только админу).
11. **Бан и «Открыть как пользователь»** работают без сервера. Бан: админ пишет `users/{uid}.ban` (`permanent`, `until`, `reason`) вместе с записью в `adminLog` (`writeBatch` в `AdminPanel.jsx`); логика — `src/admin/bans.js`, запрет действий — `isBanned()` в `firestore.rules`, сайт выкидывает забаненного (хук `useBanWatch`). «Открыть как пользователь»: состояние `viewAsUser` в `src/app/App.jsx`; везде, где нужен «текущий пользователь» для показа и записи, используй `actingUser` / `actingUid`, а для прав админа — `currentUser` / `isAdmin`. Правила разрешают админу создавать/править объявления и поездки за других. Отзывы от чужого имени запрещены. `adminLog`: создаёт только админ от своего имени, `update/delete` запрещены. Аккаунт админа для входа «номер+пароль» — служебный email `996773656576@phone.krtaxi.kg` (есть в `adminAccess.js` и `firestore.rules`).

## Языки: КЫР / РУС / ENG

- Переключатель — `src/shared/ui/LanguageSwitcher.jsx` (в шапке и на страницах входа). Выбор хранится в `localStorage` под ключом `krtax-lang`.
- Тексты в коде пишутся **по-русски** и оборачиваются в `t()` из `src/shared/i18n/i18n.js`: `t('Войти')`, `t('Свободно мест: {count}', { count })`. Переводы — `ky.js` и `en.js` в той же папке («русская фраза → перевод»). Нет перевода — показывается русский.
- Фраза идёт в `t()` через переменную (подписи вкладок, пункты меню)? Допиши её в `src/shared/i18n/extraKeys.js`.
- После правок текста запускай **`npm run i18n`** — покажет фразы без перевода.
- Названия мест в базе остаются русскими; для показа используй `placeName()` / `shortPlaceName()` из `src/shared/i18n/places.js` (в английском — латиница, области переведены вручную). Поиск понимает и латиницу.
- Склонения — `plural()` из `src/shared/text.js` (сам учитывает язык). Даты и числа — `getLocale()`.
- Админ-панель (`src/admin/`) сознательно оставлена на русском.
- Айдана получает в промпт язык сайта (`prompt.js`) и отвечает на нём.

## Демо-режим (для защиты проекта)

- Папка `src/shared/data/demo/`: `demoAds.js` (22 вымышленные поездки с водителями, госномерами, ценами), `demoNews.js` (10 старых новостей-советов), `demoCarPhotos.js` (ссылки на фото машин с Wikimedia Commons — свободные лицензии), `demoArt.js` (нарисованные аватары водителей, обложки новостей, фото салона), `demoMode.js` (переключатель).
- Ещё `demoReviews.js` (рейтинги демо-водителей) и `demoRequests.js` (демо «Ищу машину»). Бронь демо-поездки показывает весь путь, но в базу не пишется.
- Демо-данные **не пишутся в Firestore** — они подмешиваются в `usePublicData` (`ads`, `newsItems`). Админ-панель получает только настоящие данные (`realAds`, `realNews`). У демо-записей `demo: true` и значок «Демо».
- Телефоны демо-водителей вида `+996 000 …` — несуществующие, специально.
- Выключить: `DEMO_DEFAULT = false` в `demoMode.js` (или открыть сайт с `?demo=0`; `?demo=1` — включить). Удалить совсем: папку `demo/` и импорты в `src/hooks/usePublicData.js`.

## Папки и компоненты (требование владельца — соблюдать всегда)

Владелец заранее создал папки в `src/`. Используй их строго по назначению:

| Папка | Что туда класть |
|---|---|
| `src/app/layout/` | Layout — общий каркас страницы: шапка, подвал, обёртка контента, модальные окна уровня приложения |
| `src/app/router/` | маршрутизация: переключение вкладок (`activeTab`), путь `/admin`, `navigate()` |
| `src/home/` | главная страница (список объявлений, поиск, «Куда ехать?») и её части |
| `src/shared/` | переиспользуемые мелкие компоненты (кнопки, поля, бейджи, иконки) и хелперы |
| `src/assets/components/svg/` | SVG-иконки и логотипы (вместо инлайн-`<svg>` в разметке) |
| `src/assets/components/image/` | картинки (фон главной — `ala-archa-*.jpg`, Wikimedia Commons, CC BY-SA 4.0, автор Nuraikaaah — подпись автора на сайте обязательна) |
| `src/assets/more/` | прочие ресурсы |

- **Дроби интерфейс на компоненты.** Цель — примерно **30–40 компонентов** в проекте вместо одного огромного `App.jsx`. Новый блок интерфейса = новый компонент в подходящей папке (со своим `*.module.scss` при необходимости).
- Логику с состоянием выноси в хуки (`use*.js`) рядом с компонентами, которые их используют, или в `src/hooks/`.

## Стиль кода

- Функциональные компоненты и хуки, без классов. Именованные экспорты для утилит, `export default` для компонентов-страниц.
- Комментарии и тексты интерфейса — на русском.
- Без точек с запятой, одинарные кавычки, отступ 2 пробела (как в существующем коде).
- Не добавляй новые npm-зависимости без необходимости и без согласия владельца.
- Не трогай `dist/` и `node_modules/`, они генерируются автоматически.

## Состояние репозитория

Git-репозиторий находится в `krtax/`. На момент написания есть незакоммиченные изменения (админ-панель `src/admin/`, `functions/`, правки правил и `App.jsx`). Не откатывай их и не делай `git checkout`/`reset` без просьбы.
