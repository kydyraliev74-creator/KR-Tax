import Modal from '../../shared/ui/Modal.jsx'
import LocationFields from './LocationFields.jsx'
import PhotoPicker from './PhotoPicker.jsx'
import { MAX_CAR_PHOTOS } from './useAdForm.js'
import { t } from '../../shared/i18n/i18n.js'

// Окно «Добавить / Изменить поездку». Состояние и обработчики — из useAdForm.
function AdFormModal({ form, driverPhone, today }) {
  const ad = form.editingAd
  return (
    <Modal
      id="add"
      eyebrow={ad ? t('Редактирование объявления') : t('Новое объявление')}
      title={ad ? t('Изменить поездку') : t('Добавить поездку')}
      onClose={form.close}
    >
      <form className="ad-form" onSubmit={form.submit}>
        <label>{t('Откуда')}<input name="from" required defaultValue={ad?.from || ''} placeholder={t('Например: Бишкек')} /></label>
        <LocationFields location={form.location} onChange={form.changeLocation} editingAd={ad} />
        <label>{t('Дата')}<input name="date" type="date" required defaultValue={ad?.date || today} /></label>
        <label>{t('Время')}<input name="time" type="time" required defaultValue={ad?.time || '09:00'} /></label>
        <label>{t('Свободные места')}<input name="seats" type="number" required min="1" max="8" defaultValue={ad?.seats ?? 3} /></label>
        <label>{t('Цена')}<input name="price" required defaultValue={ad?.price || ''} placeholder={t('Например: 1000 сом')} /></label>
        <label>{t('Автомобиль')}<input name="car" required defaultValue={ad?.car || ''} placeholder={t('Марка и модель')} /></label>
        <label>{t('Государственный номер')}<input name="plate" required defaultValue={ad?.plate || ''} placeholder={t('Например: 01 KG 123 ABC')} /></label>
        <label className="ad-description-field">{t('Дополнительно об автомобиле')}<textarea name="description" rows="3" defaultValue={ad?.description || ''} placeholder={t('Комплектация, удобства, багаж и другие детали')} /></label>
        <PhotoPicker
          photos={form.photos}
          max={MAX_CAR_PHOTOS}
          processing={form.processing}
          keyPrefix={ad?.id || 'new'}
          onAdd={form.addPhotos}
          onRemove={form.removePhoto}
        />
        {form.error && <p className="form-error" role="alert">{form.error}</p>}
        <label>{t('Телефон')}<input name="phone" required readOnly value={driverPhone} aria-describedby="driver-phone-note" /></label>
        <span id="driver-phone-note" className="photo-hint">{t('Номер профиля водителя автоматически указан в объявлении.')}</span>
        <label>{t('Telegram (необязательно)')}<input name="telegram" defaultValue={ad?.telegram || ''} placeholder="@username" /></label>
        <button type="submit" className="submit-button" disabled={form.processing}>
          {form.processing ? t('Обрабатываем фото…') : ad ? t('Сохранить изменения') : t('Опубликовать объявление')}
        </button>
      </form>
    </Modal>
  )
}

export default AdFormModal
