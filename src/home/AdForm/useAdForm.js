import { useRef, useState } from 'react'
import { collection, doc, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase.jsx'
import { OTHER_LOCATION, locations } from '../../shared/data/locations.js'
import { compressCarPhoto, formatPhone, getAdPhotos, getErrorMessage } from '../../utils.js'
import { t } from '../../shared/i18n/i18n.js'

export const MAX_CAR_PHOTOS = 5

const has = (object, key) => Boolean(object) && Object.prototype.hasOwnProperty.call(object, key)

// Окно «Добавить / Изменить поездку»: выбор места, фото и сохранение объявления в Firestore.
// owner — водитель, от имени которого публикуется объявление; onSaved — после успешного сохранения.
export function useAdForm({ owner, ownerUid, onSaved }) {
  const [open, setOpen] = useState(false)
  const [editingAd, setEditingAd] = useState(null)
  const [location, setLocation] = useState({ oblast: '', district: '', settlement: '' })
  const [photos, setPhotos] = useState([])
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const photoTaskId = useRef(0)

  function resetPhotos() {
    photoTaskId.current += 1
    setPhotos([])
    setProcessing(false)
    setError('')
  }

  function openNew() {
    setEditingAd(null)
    setLocation({ oblast: '', district: '', settlement: '' })
    resetPhotos()
    setOpen(true)
  }

  function openEdit(ad) {
    const knownOblast = has(locations, ad.oblast)
    const districts = knownOblast ? locations[ad.oblast] : null
    const knownDistrict = has(districts, ad.district)
    setEditingAd(ad)
    setLocation({
      oblast: knownOblast ? ad.oblast : OTHER_LOCATION,
      district: knownDistrict ? ad.district : OTHER_LOCATION,
      settlement: knownDistrict && districts[ad.district].includes(ad.to) ? ad.to : OTHER_LOCATION,
    })
    resetPhotos()
    setPhotos(getAdPhotos(ad))
    setOpen(true)
  }

  function close() {
    resetPhotos()
    setOpen(false)
    setEditingAd(null)
  }

  // Смена области сбрасывает район и город, смена района — город.
  function changeLocation(field, value) {
    setLocation((current) => {
      if (field === 'oblast') return { oblast: value, district: '', settlement: '' }
      if (field === 'district') return { ...current, district: value, settlement: '' }
      return { ...current, settlement: value }
    })
  }

  async function addPhotos(event) {
    const input = event.currentTarget
    const files = Array.from(input.files || [])
    const taskId = ++photoTaskId.current
    setError('')

    if (!files.length) {
      setProcessing(false)
      return
    }
    input.value = ''
    if (photos.length + files.length > MAX_CAR_PHOTOS) {
      setProcessing(false)
      setError(t('Можно добавить не более {max} фотографий.', { max: MAX_CAR_PHOTOS }))
      return
    }

    setProcessing(true)
    try {
      const compressedPhotos = await Promise.all(files.map(compressCarPhoto))
      if (photoTaskId.current === taskId) setPhotos((current) => [...current, ...compressedPhotos])
    } catch (photoError) {
      if (photoTaskId.current === taskId) {
        setError(photoError instanceof Error ? photoError.message : t('Не удалось обработать фотографию.'))
      }
    } finally {
      if (photoTaskId.current === taskId) setProcessing(false)
    }
  }

  function removePhoto(photoIndex) {
    setPhotos((current) => current.filter((_, index) => index !== photoIndex))
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (!photos.length) {
      setError(processing ? t('Дождитесь обработки фотографии.') : t('Добавьте фото автомобиля.'))
      return
    }

    const form = new FormData(event.currentTarget)
    const plate = String(form.get('plate') || '').trim()
    if (!plate) {
      setError(t('Укажите государственный номер автомобиля.'))
      return
    }
    const phone = formatPhone(String(form.get('phone') || '').trim())
    if (!/^\+996\d{9}$/.test(phone)) {
      setError(t('Укажите действующий номер Кыргызстана в формате +996 XXX XXX XXX.'))
      return
    }

    const valueOrCustom = (value, customValue) => value === OTHER_LOCATION ? customValue.trim() : value
    const id = editingAd ? String(editingAd.id) : doc(collection(db, 'ads')).id
    setError('')
    setProcessing(true)
    try {
      // Сжатые фото хранятся прямо в документе объявления (без Firebase Storage).
      const nextAd = {
        id,
        from: form.get('from').trim(),
        to: valueOrCustom(form.get('to'), form.get('customSettlement')),
        oblast: valueOrCustom(form.get('oblast'), form.get('customOblast')),
        district: valueOrCustom(form.get('district'), form.get('customDistrict')),
        seats: Number(form.get('seats')),
        date: form.get('date'),
        time: form.get('time'),
        phone,
        telegram: form.get('telegram').trim().replace(/^@/, ''),
        price: form.get('price').trim(),
        car: form.get('car').trim(),
        plate: plate.toUpperCase(),
        description: form.get('description').trim(),
        photos: [...photos],
        owner: true,
        ownerPhone: owner.phone,
        ownerUid,
        driverName: owner.name,
        driverPhoto: owner.photo || '',
      }
      if (editingAd) await updateDoc(doc(db, 'ads', id), nextAd)
      else await setDoc(doc(db, 'ads', id), { ...nextAd, createdAt: new Date().toISOString() })
    } catch (saveError) {
      setError(getErrorMessage(saveError))
      return
    } finally {
      setProcessing(false)
    }
    close()
    onSaved()
  }

  return {
    open,
    editingAd,
    location,
    photos,
    processing,
    error,
    openNew,
    openEdit,
    close,
    changeLocation,
    addPhotos,
    removePhoto,
    submit,
  }
}
