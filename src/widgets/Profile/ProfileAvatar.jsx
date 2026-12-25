import { t } from '../../shared/i18n/i18n.js'
// Круглое фото профиля или первая буква имени, если фото нет.
function ProfileAvatar({ photo, name }) {
  return (
    <div className="profile-avatar">
      {photo ? <img src={photo} alt={t('Фото {name}', { name })} /> : <span>{name.slice(0, 1).toUpperCase()}</span>}
    </div>
  )
}

export default ProfileAvatar
