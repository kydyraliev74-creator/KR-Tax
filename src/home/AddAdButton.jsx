import Icon from '../assets/components/svg/Icons.jsx'
import { t } from '../shared/i18n/i18n.js'

// Плавающая кнопка «+ Добавить» для водителя (внизу экрана слева).
function AddAdButton({ onClick }) {
  return (
    <button type="button" className="add-button" onClick={onClick} aria-label={t('Добавить поездку')}>
      <Icon name="plus" size={22} strokeWidth={2.4} />
      <span>{t('Добавить поездку')}</span>
    </button>
  )
}

export default AddAdButton
