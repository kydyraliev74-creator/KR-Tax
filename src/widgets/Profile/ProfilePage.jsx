import { useState } from 'react'
import { compressProfilePhoto, getErrorMessage } from '../../utils.js'
import PhotoSourcePicker from '../../shared/ui/PhotoSourcePicker.jsx'
import ProfileAvatar from './ProfileAvatar.jsx'
import ProfileIdCard from './ProfileIdCard.jsx'
import { t } from '../../shared/i18n/i18n.js'

// Раздел кабинета «Моя информация»: фото, ID, имя, телефон и Gmail.
// Заголовок и кнопку «Выйти» показывает каркас кабинета (widgets/Account).
function ProfilePage({ user, onSave }) {
  const [name, setName] = useState(user.name)
  const [photo, setPhoto] = useState(user.photo || '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handlePhotoChange(event) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      setPhoto(await compressProfilePhoto(file))
      setError('')
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : t('Не удалось обработать фотографию.'))
    }
  }

  async function submitProfile(event) {
    event.preventDefault()
    if (!name.trim()) {
      setError(t('Укажите фамилию и имя.'))
      return
    }
    setSaving(true)
    try {
      await onSave(name, photo)
      setError('')
      window.alert(t('Профиль сохранён.'))
    } catch (saveError) {
      setError(getErrorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="profile-page">
      <form className="profile-form" onSubmit={submitProfile}>
        <ProfileAvatar photo={photo} name={name} />
        <ProfileIdCard userNumber={user.userNumber} />
        <label>{t('Фамилия и имя')}<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
        <label>{t('Телефон')}<input value={user.phone || ''} readOnly /></label>
        {user.email && <label>Gmail<input value={user.email} readOnly /></label>}
        <PhotoSourcePicker label={t('Фото профиля (необязательно)')} camera="user" onChange={handlePhotoChange} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="submit-button" disabled={saving}>{saving ? t('Сохраняем…') : t('Сохранить профиль')}</button>
      </form>
    </section>
  )
}

export default ProfilePage
