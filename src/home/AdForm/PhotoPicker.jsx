import PhotoSourcePicker from '../../shared/ui/PhotoSourcePicker.jsx'
import { t } from '../../shared/i18n/i18n.js'

// Выбор фото автомобиля (1–max штук) с превью и кнопкой «×» на каждом фото.
// Наличие хотя бы одного фото проверяет useAdForm при отправке.
function PhotoPicker({ photos, max, processing, keyPrefix, onAdd, onRemove }) {
  return (
    <>
      <PhotoSourcePicker
        label={t('Фотографии автомобиля')}
        hint={t('Обязательно · от 1 до {max} фото · JPG, PNG или WebP · до 10 МБ каждое', { max })}
        multiple
        disabled={processing || photos.length >= max}
        onChange={onAdd}
      />
      {photos.length > 0 && (
        <div className="photo-gallery-preview" aria-label={t('Выбранные фотографии автомобиля')}>
          {photos.map((photo, index) => (
            <div className="photo-preview-item" key={`${keyPrefix}-photo-${index}`}>
              <img src={photo} alt={t('Предпросмотр фотографии {number}', { number: index + 1 })} />
              <button
                type="button"
                aria-label={t('Удалить фотографию {number}', { number: index + 1 })}
                disabled={processing}
                onClick={() => onRemove(index)}
              >
                ×
              </button>
            </div>
          ))}
          <p className="photo-gallery-count">{t('{count} из {max} фотографий выбрано', { count: photos.length, max })}</p>
        </div>
      )}
      {processing && <p className="photo-status" role="status">{t('Обрабатываем фотографию…')}</p>}
    </>
  )
}

export default PhotoPicker
