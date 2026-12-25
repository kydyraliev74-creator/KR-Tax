import { t } from '../../shared/i18n/i18n.js'
// Сообщение «Аккаунт заблокирован…» с причиной и сроком. Кнопка «×» скрывает его.
function BanNotice({ message, onClose }) {
  return (
    <div className="form-error firebase-error ban-notice" role="alert">
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label={t('Скрыть сообщение')}>×</button>
    </div>
  )
}

export default BanNotice
