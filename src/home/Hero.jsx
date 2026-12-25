import { useMemo } from 'react'
import CountUp from '../shared/ui/CountUp.jsx'
import { plural } from '../shared/text.js'
import CityChips from './CityChips.jsx'
import HeroPhoto from './HeroPhoto.jsx'
import SearchBox from './SearchBox.jsx'
import { t } from '../shared/i18n/i18n.js'

// Первый экран главной: заголовок, поиск, быстрые города и живые цифры.
// Фон — настоящее фото гор Ала-Арчи (HeroPhoto) с затемнением для читаемости.
function Hero({ ads, today, search, onSearchChange, onOpenMap }) {
  const stats = useMemo(() => {
    const upcoming = ads.filter((ad) => ad.date >= today)
    return {
      today: ads.filter((ad) => ad.date === today).length,
      upcoming: upcoming.length,
      directions: new Set(upcoming.map((ad) => ad.to)).size,
      seats: upcoming.reduce((sum, ad) => sum + (Number(ad.seats) || 0), 0),
    }
  }, [ads, today])

  return (
    <section className="hero">
      <HeroPhoto />

      <div className="hero-content">
        <span className="hero-badge">
          <i className="live-dot" />
          {stats.today > 0
            ? t('Сегодня {count} {trips}', { count: stats.today, trips: plural(stats.today, 'поездка', 'поездки', 'поездок') })
            : t('Поездки по всей стране')}
        </span>
        <h1 className="hero-title">
          {t('Поездки по Кыргызстану')} <span className="hero-title-accent">{t('напрямую с водителем')}</span>
        </h1>
        <p className="hero-subtitle">
          {t('Найдите машину до любого города или села, посмотрите маршрут на карте и договоритесь в один клик — без посредников и комиссий.')}
        </p>
        <SearchBox search={search} onSearchChange={onSearchChange} onOpenMap={onOpenMap} />
        <CityChips search={search} onSearchChange={onSearchChange} />
      </div>

      <dl className="hero-stats">
        <div><dt>{t('предстоящих поездок')}</dt><dd><CountUp value={stats.upcoming} /></dd></div>
        <div><dt>{t('направлений')}</dt><dd><CountUp value={stats.directions} /></dd></div>
        <div><dt>{t('свободных мест')}</dt><dd><CountUp value={stats.seats} /></dd></div>
        <div><dt>{t('комиссия сервиса')}</dt><dd>0 <small>{t('сом')}</small></dd></div>
      </dl>
    </section>
  )
}

export default Hero
