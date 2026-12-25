import Icon from '../assets/components/svg/Icons.jsx'
import { t } from '../shared/i18n/i18n.js'

// Меню «⋮» на своей карточке объявления: «Изменить» и «Удалить».
function AdCardMenu({ car, open, onToggle, onEdit, onDelete }) {
  return (
    <div className="ad-actions">
      <button
        type="button"
        className="ad-menu-trigger"
        aria-label={t('Действия с объявлением {car}', { car })}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={onToggle}
      >
        <Icon name="dots" size={18} />
      </button>
      {open && (
        <div className="ad-menu" role="menu">
          <button type="button" role="menuitem" onClick={onEdit}><Icon name="edit" size={16} />{t('Изменить')}</button>
          <button type="button" role="menuitem" className="delete-action" onClick={onDelete}><Icon name="trash" size={16} />{t('Удалить')}</button>
        </div>
      )}
    </div>
  )
}

export default AdCardMenu
