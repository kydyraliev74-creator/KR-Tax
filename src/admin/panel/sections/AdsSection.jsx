import { useMemo, useState } from 'react'
import { getAdPhotos } from '../../../utils.js'
import { downloadCsv, includesText } from '../adminUtils.js'
import { Badge, Card, EmptyRow, Row, Segmented, Toolbar } from '../ui.jsx'
import styles from '../admin.module.scss'

const CSV_COLUMNS = [
  { label: 'Откуда', value: (ad) => ad.from },
  { label: 'Куда', value: (ad) => ad.to },
  { label: 'Область', value: (ad) => ad.oblast },
  { label: 'Район', value: (ad) => ad.district },
  { label: 'Дата', value: (ad) => ad.date },
  { label: 'Время', value: (ad) => ad.time },
  { label: 'Места', value: (ad) => ad.seats },
  { label: 'Цена', value: (ad) => ad.price },
  { label: 'Автомобиль', value: (ad) => ad.car },
  { label: 'Госномер', value: (ad) => ad.plate },
  { label: 'Водитель', value: (ad) => ad.driverName },
  { label: 'Телефон', value: (ad) => ad.phone },
]

// Раздел «Объявления»: фильтр предстоящие / прошедшие / все, открыть и удалить.
function AdsSection({ ads, today, search, summary, actions, onOpenAd }) {
  const [filter, setFilter] = useState('upcoming')

  const filteredAds = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return ads
      .filter((ad) => filter === 'all' || (filter === 'upcoming' ? ad.date >= today : ad.date < today))
      .filter((ad) => includesText([ad.from, ad.to, ad.oblast, ad.district, ad.car, ad.plate, ad.phone, ad.driverName], needle))
      .sort((a, b) => (filter === 'past'
        ? `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)
        : `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)))
  }, [ads, filter, search, today])

  return (
    <Card
      title="Все объявления"
      count={filteredAds.length}
      actions={(
        <button
          type="button"
          className={styles.dangerButton}
          onClick={actions.deletePastAds}
          disabled={actions.busyId === 'past-ads' || summary.ads === summary.upcomingAds}
        >
          {actions.busyId === 'past-ads' ? 'Удаляем…' : 'Удалить прошедшие'}
        </button>
      )}
    >
      <Toolbar onExport={() => downloadCsv(`krtaxi-ads-${today}.csv`, CSV_COLUMNS, filteredAds)}>
        <Segmented
          label="Фильтр объявлений"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'upcoming', label: 'Предстоящие', count: summary.upcomingAds },
            { value: 'past', label: 'Прошедшие', count: summary.ads - summary.upcomingAds },
            { value: 'all', label: 'Все', count: summary.ads },
          ]}
        />
      </Toolbar>
      {filteredAds.length ? filteredAds.map((ad) => {
        const photo = getAdPhotos(ad)[0]
        return (
          <Row
            key={ad.id}
            media={photo ? <img className={styles.thumb} src={photo} alt="" loading="lazy" /> : <span className={styles.thumb} />}
            title={(
              <>
                {ad.from} → {ad.to}
                {ad.date < today && <Badge tone="muted">прошло</Badge>}
                {ad.date === today && <Badge>сегодня</Badge>}
                {ad.demo && <Badge tone="yellow">демо</Badge>}
              </>
            )}
            actions={(
              <>
                <button type="button" className={styles.ghostButton} onClick={() => onOpenAd(ad.id)}>Открыть</button>
                <button type="button" className={styles.dangerButton} disabled={actions.busyId === ad.id} onClick={() => actions.deleteAd(ad)}>Удалить</button>
              </>
            )}
          >
            <small>{ad.date} в {ad.time} · {ad.seats} мест · {ad.price}</small>
            <small>{ad.car}{ad.plate ? ` · ${ad.plate}` : ''} · {ad.driverName || 'Водитель'} · <a href={`tel:${ad.phone}`}>{ad.phone}</a></small>
          </Row>
        )
      }) : <EmptyRow>Ничего не найдено.</EmptyRow>}
    </Card>
  )
}

export default AdsSection
