import { t } from '../../shared/i18n/i18n.js'
// Готовит фото для отправки в Gemini: уменьшает до 1280 px по большей стороне и сжимает в JPEG.
// Возвращает { preview (data-URL для показа), mimeType, data (base64 без префикса) }.
const MAX_SIDE = 1280
const MAX_FILE_SIZE = 15 * 1024 * 1024

export async function prepareChatImage(file) {
  if (!file.type.startsWith('image/')) throw new Error(t('Можно прикрепить только изображение.'))
  if (file.size > MAX_FILE_SIZE) throw new Error(t('Фото слишком большое (больше 15 МБ).'))

  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()

  const preview = canvas.toDataURL('image/jpeg', 0.85)
  return { preview, mimeType: 'image/jpeg', data: preview.split(',')[1] }
}
