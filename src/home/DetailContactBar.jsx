import Icon from '../assets/components/svg/Icons.jsx'
import { t } from '../shared/i18n/i18n.js'

// Нижняя панель на странице поездки (видна только на телефоне):
// «Позвонить» и главное действие — «Забронировать» или «WhatsApp».
function DetailContactBar({ phone, whatsappUrl, canBook, busy, onBook }) {
  return (
    <div className="detail-contact-bar">
      <a className="bar-call" href={`tel:${phone}`}>
        <Icon name="phone" size={18} />{t('Позвонить')}
      </a>
      {canBook ? (
        <button type="button" className="bar-main" onClick={onBook} disabled={busy}>
          <Icon name="check" size={18} />{busy ? t('Минутку…') : t('Забронировать')}
        </button>
      ) : (
        <a className="bar-main" href={whatsappUrl} target="_blank" rel="noreferrer">
          <Icon name="chat" size={18} />WhatsApp
        </a>
      )}
    </div>
  )
}

export default DetailContactBar
