import Icon from '../assets/components/svg/Icons.jsx'
import { t } from '../shared/i18n/i18n.js'

// Кнопки связи с водителем: позвонить, WhatsApp, Telegram.
function ContactLinks({ phone, telegram }) {
  const digits = phone.replace(/\D/g, '')
  const telegramUrl = telegram ? `https://t.me/${telegram.replace(/^@/, '')}` : `https://t.me/+${digits}`
  return (
    <div className="contact-row" aria-label={t('Связаться с водителем')}>
      <a className="call-button" href={`tel:${phone}`}>
        <Icon name="phone" size={17} />{t('Позвонить')}
      </a>
      <a className="messenger-button whatsapp" href={`https://wa.me/${digits}`} target="_blank" rel="noreferrer" aria-label={t('Написать в WhatsApp')} title="WhatsApp">
        <Icon name="chat" size={18} /><span>WhatsApp</span>
      </a>
      <a className="messenger-button telegram" href={telegramUrl} target="_blank" rel="noreferrer" aria-label={t('Написать в Telegram')} title="Telegram">
        <Icon name="send" size={17} /><span>Telegram</span>
      </a>
    </div>
  )
}

export default ContactLinks
