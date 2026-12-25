import Icon from '../../assets/components/svg/Icons.jsx'
import styles from './PhotoSourcePicker.module.scss'
import { t } from '../i18n/i18n.js'

const IMAGE_TYPES = 'image/jpeg,image/png,image/webp'

// Откуда взять фото. «Камера» на телефоне сразу открывает съёмку (capture),
// «Файлы» — файловый менеджер (без фильтра accept, иначе Android откроет галерею).
// Неподходящий формат всё равно отсеет сжатие фото в utils.js.
const SOURCES = [
  { key: 'gallery', label: 'Галерея', icon: 'image', accept: IMAGE_TYPES },
  { key: 'camera', label: 'Камера', icon: 'camera', accept: 'image/*', capture: true },
  { key: 'files', label: 'Файлы', icon: 'folder' },
]

// Три кнопки «Галерея / Камера / Файлы». Каждая — <label> со скрытым <input type="file">,
// поэтому onChange получает обычное событие input, как раньше.
function PhotoSourceOptions({ multiple = false, disabled = false, camera = 'environment', onChange, className = '' }) {
  return (
    <div className={`${styles.options} ${className}`} role="group" aria-label={t('Откуда взять фото')}>
      {SOURCES.map((source) => (
        <label key={source.key} className={styles.option} data-disabled={disabled || undefined}>
          <Icon name={source.icon} size={18} />
          <span>{t(source.label)}</span>
          <input
            type="file"
            className={styles.input}
            accept={source.accept}
            capture={source.capture ? camera : undefined}
            multiple={multiple && !source.capture}
            disabled={disabled}
            onChange={onChange}
          />
        </label>
      ))}
    </div>
  )
}

// Поле формы: подпись, три кнопки выбора и подсказка.
function PhotoSourcePicker({ label, hint, multiple, disabled, camera, onChange }) {
  return (
    <div className="photo-upload-label">
      <span>{label}</span>
      <PhotoSourceOptions multiple={multiple} disabled={disabled} camera={camera} onChange={onChange} />
      {hint && <span className="photo-hint">{hint}</span>}
    </div>
  )
}

export { PhotoSourceOptions }
export default PhotoSourcePicker
