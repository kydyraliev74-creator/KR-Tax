import Icon from '../../assets/components/svg/Icons.jsx'
import { formatDayLabel } from '../../shared/date.js'
import { t } from '../../shared/i18n/i18n.js'
import { placeName } from '../../shared/i18n/places.js'
import { getAdPhotos } from '../../utils.js'
import styles from './AiChat.module.scss'

// Карточка поездки внутри ответа Айданы: фото машины, маршрут, время, цена и кнопка «Открыть».
function ChatTripCard({ ad, today, onOpen }) {
  const photo = getAdPhotos(ad)[0]
  return (
    <button type="button" className={styles.tripCard} onClick={() => onOpen(ad.id)}>
      <span className={styles.tripPhoto}>
        {photo ? <img src={photo} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <Icon name="car" size={22} />}
      </span>
      <span className={styles.tripInfo}>
        <strong>{placeName(ad.from)} → {placeName(ad.to)}</strong>
        <small>
          <Icon name="clock" size={13} />{formatDayLabel(ad.date, today)} · {ad.time}
          <Icon name="seat" size={13} />{ad.seats}
        </small>
        <small>{ad.car}</small>
      </span>
      <span className={styles.tripSide}>
        <b>{ad.price}</b>
        <span className={styles.tripOpen}>{t('Открыть')}<Icon name="arrowRight" size={13} /></span>
      </span>
    </button>
  )
}

export default ChatTripCard
