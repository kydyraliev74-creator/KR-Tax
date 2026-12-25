import { OTHER_LOCATION, locations } from '../../shared/data/locations.js'
import LocationSelect from './LocationSelect.jsx'

// Три связанных списка: область → район → населённый пункт.
function LocationFields({ location, onChange, editingAd }) {
  const { oblast, district, settlement } = location
  const knownOblast = oblast && oblast !== OTHER_LOCATION && locations[oblast]
  const districts = knownOblast ? Object.keys(locations[oblast]) : []
  const settlements = knownOblast && district && district !== OTHER_LOCATION
    ? locations[oblast]?.[district] || []
    : []

  return (
    <>
      <LocationSelect
        label="Область"
        name="oblast"
        placeholder="Выберите область"
        options={Object.keys(locations)}
        value={oblast}
        onChange={(value) => onChange('oblast', value)}
        customName="customOblast"
        customLabel="Своя область"
        customPlaceholder="Введите область"
        customDefault={editingAd?.oblast}
      />
      <LocationSelect
        label="Район"
        name="district"
        placeholder="Выберите район"
        options={districts}
        value={district}
        onChange={(value) => onChange('district', value)}
        disabled={!oblast}
        customName="customDistrict"
        customLabel="Свой район"
        customPlaceholder="Введите район"
        customDefault={editingAd?.district}
      />
      <LocationSelect
        label="Куда ехать"
        name="to"
        placeholder="Выберите населённый пункт"
        options={settlements}
        value={settlement}
        onChange={(value) => onChange('settlement', value)}
        disabled={!district}
        customName="customSettlement"
        customLabel="Свой город / село"
        customPlaceholder="Введите населённый пункт"
        customDefault={editingAd?.to}
      />
    </>
  )
}

export default LocationFields
