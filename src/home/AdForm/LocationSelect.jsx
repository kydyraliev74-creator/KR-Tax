import { OTHER_LOCATION } from '../../shared/data/locations.js'
import { t } from '../../shared/i18n/i18n.js'
import { placeName } from '../../shared/i18n/places.js'

// Выпадающий список места с пунктом «Другое…». Если выбрано «Другое…» — под ним поле для своего названия.
function LocationSelect({ label, name, placeholder, options, value, onChange, disabled, customName, customLabel, customPlaceholder, customDefault }) {
  return (
    <>
      <label>
        {t(label)}
        <select name={name} required value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}>
          <option value="" disabled>{t(placeholder)}</option>
          {options.map((option) => <option key={option} value={option}>{placeName(option)}</option>)}
          <option value={OTHER_LOCATION}>{t('Другое…')}</option>
        </select>
      </label>
      {value === OTHER_LOCATION && (
        <label>{t(customLabel)}<input name={customName} required defaultValue={customDefault || ''} placeholder={t(customPlaceholder)} /></label>
      )}
    </>
  )
}

export default LocationSelect
