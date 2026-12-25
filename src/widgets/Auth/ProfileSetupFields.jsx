import { getAccountPhone } from '../../admin/adminAccess.js'
import PhotoSourcePicker from '../../shared/ui/PhotoSourcePicker.jsx'
import PhoneInput from './PhoneInput.jsx'
import { t } from '../../shared/i18n/i18n.js'

// Шаг «Настройка профиля» после первого входа: имя, телефон, email, тип аккаунта, фото.
// registeredPhone — номер, указанный при регистрации с email (показываем его без изменения).
function ProfileSetupFields({ notice, account, registeredPhone, photo, onPhotoChange }) {
  const accountPhone = getAccountPhone(account)
  const isGoogle = account?.providerData?.some((item) => item.providerId === 'google.com')
  return (
    <>
      {notice && <p className="account-notice auth-notice-highlight">{notice}</p>}
      <label>{t('Фамилия и имя')}<input name="name" required placeholder={t('Например: Айбек Осмонов')} defaultValue={account?.displayName || ''} /></label>
      {accountPhone ? (
        <label>{t('Номер телефона')}<input value={accountPhone} readOnly /></label>
      ) : (
        <>
          <label>{isGoogle ? 'Gmail' : 'Email'}<input value={account?.email || ''} readOnly /></label>
          {registeredPhone ? (
            <label>{t('Номер телефона')}<input name="contactPhone" value={registeredPhone} readOnly /></label>
          ) : (
            <label>{t('Телефон для связи')}<PhoneInput name="contactPhone" /></label>
          )}
        </>
      )}
      <label>{t('Тип аккаунта')}
        <select name="role" required defaultValue="client">
          <option value="client">{t('Клиент / обычный пользователь')}</option>
          <option value="driver">{t('Водитель')}</option>
        </select>
      </label>
      <PhotoSourcePicker label={t('Фото профиля (необязательно)')} camera="user" onChange={onPhotoChange} />
      {photo && <img className="account-photo-preview" src={photo} alt={t('Фото профиля')} />}
    </>
  )
}

export default ProfileSetupFields
